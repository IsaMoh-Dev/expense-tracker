package com.expensetracker.service;

import com.expensetracker.dto.TransactionDtos.*;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.model.*;
import com.expensetracker.repository.AccountRepository;
import com.expensetracker.repository.CategoryRepository;
import com.expensetracker.repository.TransactionRepository;
import com.expensetracker.security.CurrentUserService;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final AccountRepository accountRepository;
    private final AccountService accountService;
    private final CurrentUserService currentUserService;

    public TransactionService(
            TransactionRepository transactionRepository,
            CategoryRepository categoryRepository,
            AccountRepository accountRepository,
            AccountService accountService,
            CurrentUserService currentUserService) {
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.accountRepository = accountRepository;
        this.accountService = accountService;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public PagedTransactionResponse getTransactions(
            TransactionType type,
            Long categoryId,
            Long accountId,
            LocalDate startDate,
            LocalDate endDate,
            String keyword,
            BigDecimal minAmount,
            BigDecimal maxAmount,
            String sortBy,
            String sortDir,
            int page,
            int size) {

        Long userId = currentUserService.getCurrentUserId();
        Specification<Transaction> spec = buildSpec(userId, type, categoryId, accountId, startDate, endDate, keyword, minAmount, maxAmount);

        String validSortField = switch (sortBy != null ? sortBy : "date") {
            case "amount" -> "amount";
            case "description" -> "description";
            default -> "date";
        };
        Sort.Direction dir = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Sort sort = Sort.by(dir, validSortField).and(Sort.by(Sort.Direction.DESC, "createdAt"));

        Page<Transaction> resultPage = transactionRepository.findAll(spec, PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)), sort));

        // Totals across all matching records
        List<Transaction> allMatching = transactionRepository.findAll(spec);
        BigDecimal totalIncome = BigDecimal.ZERO;
        BigDecimal totalExpense = BigDecimal.ZERO;
        for (Transaction t : allMatching) {
            if (t.getType() == TransactionType.INCOME) totalIncome = totalIncome.add(t.getAmount());
            else totalExpense = totalExpense.add(t.getAmount());
        }

        List<TransactionResponse> items = resultPage.getContent().stream().map(this::mapToResponse).toList();
        return new PagedTransactionResponse(
                items,
                resultPage.getNumber(),
                resultPage.getSize(),
                resultPage.getTotalElements(),
                resultPage.getTotalPages(),
                totalIncome,
                totalExpense
        );
    }

    @Transactional(readOnly = true)
    public TransactionResponse getTransactionById(Long id) {
        Long userId = currentUserService.getCurrentUserId();
        Transaction t = transactionRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ResourceNotFoundException.forTransaction(id));
        return mapToResponse(t);
    }

    @Transactional
    public TransactionResponse createTransaction(TransactionRequest request) {
        User user = currentUserService.getCurrentUser();
        Category category = categoryRepository.findByIdAndUserId(request.categoryId(), user.getId())
                .orElseThrow(() -> ResourceNotFoundException.forCategory(request.categoryId()));

        Account account = null;
        if (request.accountId() != null) {
            account = accountRepository.findByIdAndUserId(request.accountId(), user.getId())
                    .orElseThrow(() -> ResourceNotFoundException.forAccount(request.accountId()));
        }

        Transaction t = new Transaction();
        t.setUser(user);
        t.setCategory(category);
        t.setAccount(account);
        t.setType(request.type());
        t.setAmount(request.amount());
        t.setDescription(request.description().trim());
        t.setMerchant(trimOrNull(request.merchant()));
        t.setDate(request.date());
        t.setPaymentMethod(trimOrNull(request.paymentMethod()));
        t.setTags(trimOrNull(request.tags()));
        t.setNotes(trimOrNull(request.notes()));

        Transaction saved = transactionRepository.save(t);
        accountService.applyBalanceDelta(account, t.getType(), t.getAmount(), false);
        return mapToResponse(saved);
    }

    @Transactional
    public TransactionResponse updateTransaction(Long id, TransactionRequest request) {
        Long userId = currentUserService.getCurrentUserId();
        Transaction existing = transactionRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ResourceNotFoundException.forTransaction(id));

        Category category = categoryRepository.findByIdAndUserId(request.categoryId(), userId)
                .orElseThrow(() -> ResourceNotFoundException.forCategory(request.categoryId()));

        Account newAccount = null;
        if (request.accountId() != null) {
            newAccount = accountRepository.findByIdAndUserId(request.accountId(), userId)
                    .orElseThrow(() -> ResourceNotFoundException.forAccount(request.accountId()));
        }

        // Reverse old account delta before applying new one
        accountService.applyBalanceDelta(existing.getAccount(), existing.getType(), existing.getAmount(), true);

        existing.setCategory(category);
        existing.setAccount(newAccount);
        existing.setType(request.type());
        existing.setAmount(request.amount());
        existing.setDescription(request.description().trim());
        existing.setMerchant(trimOrNull(request.merchant()));
        existing.setDate(request.date());
        existing.setPaymentMethod(trimOrNull(request.paymentMethod()));
        existing.setTags(trimOrNull(request.tags()));
        existing.setNotes(trimOrNull(request.notes()));

        Transaction saved = transactionRepository.save(existing);
        accountService.applyBalanceDelta(newAccount, saved.getType(), saved.getAmount(), false);
        return mapToResponse(saved);
    }

    @Transactional
    public void deleteTransaction(Long id) {
        Long userId = currentUserService.getCurrentUserId();
        Transaction existing = transactionRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ResourceNotFoundException.forTransaction(id));

        accountService.applyBalanceDelta(existing.getAccount(), existing.getType(), existing.getAmount(), true);
        transactionRepository.delete(existing);
    }

    @Transactional(readOnly = true)
    public String exportCsv(
            TransactionType type,
            Long categoryId,
            Long accountId,
            LocalDate startDate,
            LocalDate endDate,
            String keyword) {

        Long userId = currentUserService.getCurrentUserId();
        Specification<Transaction> spec = buildSpec(userId, type, categoryId, accountId, startDate, endDate, keyword, null, null);
        List<Transaction> list = transactionRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "date", "createdAt"));

        StringBuilder sb = new StringBuilder();
        sb.append("Date,Type,Description,Merchant,Category,Account,Amount,Payment Method,Tags,Notes\n");
        for (Transaction t : list) {
            sb.append(csvCell(t.getDate().toString())).append(',')
              .append(csvCell(t.getType().name())).append(',')
              .append(csvCell(t.getDescription())).append(',')
              .append(csvCell(t.getMerchant())).append(',')
              .append(csvCell(t.getCategory().getName())).append(',')
              .append(csvCell(t.getAccount() != null ? t.getAccount().getName() : "")).append(',')
              .append(t.getAmount().toPlainString()).append(',')
              .append(csvCell(t.getPaymentMethod())).append(',')
              .append(csvCell(t.getTags())).append(',')
              .append(csvCell(t.getNotes())).append('\n');
        }
        return sb.toString();
    }

    public TransactionResponse mapToResponse(Transaction t) {
        return new TransactionResponse(
                t.getId(),
                t.getType(),
                t.getAmount(),
                t.getDescription(),
                t.getMerchant(),
                t.getDate(),
                t.getPaymentMethod(),
                t.getTags(),
                t.getNotes(),
                t.getCategory().getId(),
                t.getCategory().getName(),
                t.getCategory().getColor(),
                t.getCategory().getIcon(),
                t.getAccount() != null ? t.getAccount().getId() : null,
                t.getAccount() != null ? t.getAccount().getName() : null,
                t.getAccount() != null ? t.getAccount().getIcon() : null,
                t.getCreatedAt(),
                t.getUpdatedAt()
        );
    }

    private Specification<Transaction> buildSpec(
            Long userId,
            TransactionType type,
            Long categoryId,
            Long accountId,
            LocalDate startDate,
            LocalDate endDate,
            String keyword,
            BigDecimal minAmount,
            BigDecimal maxAmount) {

        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("user").get("id"), userId));

            if (type != null) {
                predicates.add(cb.equal(root.get("type"), type));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (accountId != null) {
                predicates.add(cb.equal(root.get("account").get("id"), accountId));
            }
            if (startDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("date"), startDate));
            }
            if (endDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("date"), endDate));
            }
            if (minAmount != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("amount"), minAmount));
            }
            if (maxAmount != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("amount"), maxAmount));
            }
            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("description")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("merchant"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("notes"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("tags"), "")), pattern)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private String trimOrNull(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }

    private String csvCell(String value) {
        if (value == null) return "";
        String escaped = value.replace("\"", "\"\"");
        return "\"" + escaped + "\"";
    }
}
