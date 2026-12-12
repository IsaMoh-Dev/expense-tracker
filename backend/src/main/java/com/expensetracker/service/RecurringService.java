package com.expensetracker.service;

import com.expensetracker.dto.RecurringDtos.*;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.model.*;
import com.expensetracker.repository.AccountRepository;
import com.expensetracker.repository.CategoryRepository;
import com.expensetracker.repository.RecurringTransactionRepository;
import com.expensetracker.repository.TransactionRepository;
import com.expensetracker.security.CurrentUserService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class RecurringService {

    private static final Logger log = LoggerFactory.getLogger(RecurringService.class);

    private final RecurringTransactionRepository recurringRepository;
    private final CategoryRepository categoryRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final AccountService accountService;
    private final CurrentUserService currentUserService;

    public RecurringService(
            RecurringTransactionRepository recurringRepository,
            CategoryRepository categoryRepository,
            AccountRepository accountRepository,
            TransactionRepository transactionRepository,
            AccountService accountService,
            CurrentUserService currentUserService) {
        this.recurringRepository = recurringRepository;
        this.categoryRepository = categoryRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.accountService = accountService;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public List<RecurringResponse> getAllRecurring() {
        Long userId = currentUserService.getCurrentUserId();
        return recurringRepository.findByUserIdOrderByActiveDescNextRunDateAsc(userId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public RecurringResponse createRecurring(RecurringRequest request) {
        User user = currentUserService.getCurrentUser();
        Category category = categoryRepository.findByIdAndUserId(request.categoryId(), user.getId())
                .orElseThrow(() -> ResourceNotFoundException.forCategory(request.categoryId()));

        Account account = null;
        if (request.accountId() != null) {
            account = accountRepository.findByIdAndUserId(request.accountId(), user.getId())
                    .orElseThrow(() -> ResourceNotFoundException.forAccount(request.accountId()));
        }

        RecurringTransaction rule = new RecurringTransaction();
        rule.setUser(user);
        rule.setCategory(category);
        rule.setAccount(account);
        rule.setType(request.type());
        rule.setAmount(request.amount());
        rule.setDescription(request.description().trim());
        rule.setMerchant(request.merchant() != null && !request.merchant().isBlank() ? request.merchant().trim() : null);
        rule.setFrequency(request.frequency());
        rule.setNextRunDate(request.nextRunDate());
        rule.setActive(request.active() == null || request.active());
        rule.setNotes(request.notes());

        return mapToResponse(recurringRepository.save(rule));
    }

    @Transactional
    public RecurringResponse updateRecurring(Long id, RecurringRequest request) {
        Long userId = currentUserService.getCurrentUserId();
        RecurringTransaction rule = recurringRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ResourceNotFoundException.forRecurring(id));

        Category category = categoryRepository.findByIdAndUserId(request.categoryId(), userId)
                .orElseThrow(() -> ResourceNotFoundException.forCategory(request.categoryId()));

        Account account = null;
        if (request.accountId() != null) {
            account = accountRepository.findByIdAndUserId(request.accountId(), userId)
                    .orElseThrow(() -> ResourceNotFoundException.forAccount(request.accountId()));
        }

        rule.setCategory(category);
        rule.setAccount(account);
        rule.setType(request.type());
        rule.setAmount(request.amount());
        rule.setDescription(request.description().trim());
        rule.setMerchant(request.merchant() != null && !request.merchant().isBlank() ? request.merchant().trim() : null);
        rule.setFrequency(request.frequency());
        rule.setNextRunDate(request.nextRunDate());
        if (request.active() != null) rule.setActive(request.active());
        rule.setNotes(request.notes());

        return mapToResponse(recurringRepository.save(rule));
    }

    @Transactional
    public RecurringResponse toggleActive(Long id) {
        Long userId = currentUserService.getCurrentUserId();
        RecurringTransaction rule = recurringRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ResourceNotFoundException.forRecurring(id));
        rule.setActive(!rule.isActive());
        return mapToResponse(recurringRepository.save(rule));
    }

    @Transactional
    public RecurringResponse runNow(Long id) {
        Long userId = currentUserService.getCurrentUserId();
        RecurringTransaction rule = recurringRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ResourceNotFoundException.forRecurring(id));
        executeRule(rule, LocalDate.now());
        return mapToResponse(rule);
    }

    @Transactional
    public void deleteRecurring(Long id) {
        Long userId = currentUserService.getCurrentUserId();
        RecurringTransaction rule = recurringRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ResourceNotFoundException.forRecurring(id));
        recurringRepository.delete(rule);
    }

    @Scheduled(cron = "0 0 1 * * *")
    @Transactional
    public void processDueRecurringTransactions() {
        LocalDate today = LocalDate.now();
        List<RecurringTransaction> due = recurringRepository.findByActiveTrueAndNextRunDateLessThanEqual(today);
        if (due.isEmpty()) return;

        log.info("Processing {} due recurring transaction rules", due.size());
        for (RecurringTransaction rule : due) {
            executeRule(rule, rule.getNextRunDate());
        }
    }

    private void executeRule(RecurringTransaction rule, LocalDate txDate) {
        Transaction tx = new Transaction();
        tx.setUser(rule.getUser());
        tx.setCategory(rule.getCategory());
        tx.setAccount(rule.getAccount());
        tx.setRecurringTransaction(rule);
        tx.setType(rule.getType());
        tx.setAmount(rule.getAmount());
        tx.setDescription(rule.getDescription());
        tx.setMerchant(rule.getMerchant());
        tx.setDate(txDate);
        tx.setPaymentMethod("Recurring Auto-Post");
        tx.setNotes(rule.getNotes());

        transactionRepository.save(tx);
        accountService.applyBalanceDelta(rule.getAccount(), rule.getType(), rule.getAmount(), false);

        rule.setLastRunDate(txDate);
        rule.setNextRunDate(advanceDate(rule.getNextRunDate(), rule.getFrequency()));
        recurringRepository.save(rule);
    }

    private LocalDate advanceDate(LocalDate current, RecurrenceFrequency frequency) {
        return switch (frequency) {
            case DAILY -> current.plusDays(1);
            case WEEKLY -> current.plusWeeks(1);
            case MONTHLY -> current.plusMonths(1);
            case YEARLY -> current.plusYears(1);
        };
    }

    public RecurringResponse mapToResponse(RecurringTransaction r) {
        return new RecurringResponse(
                r.getId(),
                r.getType(),
                r.getAmount(),
                r.getDescription(),
                r.getMerchant(),
                r.getFrequency(),
                r.getNextRunDate(),
                r.getLastRunDate(),
                r.isActive(),
                r.getNotes(),
                r.getCategory().getId(),
                r.getCategory().getName(),
                r.getCategory().getColor(),
                r.getCategory().getIcon(),
                r.getAccount() != null ? r.getAccount().getId() : null,
                r.getAccount() != null ? r.getAccount().getName() : null
        );
    }
}
