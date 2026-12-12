package com.expensetracker.service;

import com.expensetracker.dto.AccountDtos.*;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.model.Account;
import com.expensetracker.model.TransactionType;
import com.expensetracker.model.User;
import com.expensetracker.repository.AccountRepository;
import com.expensetracker.repository.TransactionRepository;
import com.expensetracker.security.CurrentUserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class AccountService {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final CurrentUserService currentUserService;

    public AccountService(
            AccountRepository accountRepository,
            TransactionRepository transactionRepository,
            CurrentUserService currentUserService) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> getAllAccounts() {
        Long userId = currentUserService.getCurrentUserId();
        return accountRepository.findByUserIdOrderByIsDefaultDescNameAsc(userId)
                .stream()
                .map(a -> mapToResponse(a, userId))
                .toList();
    }

    @Transactional
    public AccountResponse createAccount(AccountRequest request) {
        User user = currentUserService.getCurrentUser();
        boolean makeDefault = Boolean.TRUE.equals(request.isDefault());
        if (makeDefault) {
            clearDefaultForUser(user.getId());
        }

        Account account = new Account();
        account.setUser(user);
        account.setName(request.name().trim());
        account.setType(request.type());
        account.setBalance(request.balance());
        account.setCurrency(user.getCurrency());
        account.setColor(request.color() != null ? request.color() : "#3b82f6");
        account.setIcon(request.icon() != null && !request.icon().isBlank() ? request.icon().trim() : "💳");
        account.setDefault(makeDefault);

        Account saved = accountRepository.save(account);
        return mapToResponse(saved, user.getId());
    }

    @Transactional
    public AccountResponse updateAccount(Long id, AccountRequest request) {
        Long userId = currentUserService.getCurrentUserId();
        Account account = accountRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ResourceNotFoundException.forAccount(id));

        if (Boolean.TRUE.equals(request.isDefault()) && !account.isDefault()) {
            clearDefaultForUser(userId);
        }

        account.setName(request.name().trim());
        account.setType(request.type());
        account.setBalance(request.balance());
        if (request.color() != null) account.setColor(request.color());
        if (request.icon() != null && !request.icon().isBlank()) account.setIcon(request.icon().trim());
        if (request.isDefault() != null) account.setDefault(request.isDefault());

        return mapToResponse(accountRepository.save(account), userId);
    }

    @Transactional
    public void deleteAccount(Long id) {
        Long userId = currentUserService.getCurrentUserId();
        Account account = accountRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ResourceNotFoundException.forAccount(id));
        accountRepository.delete(account);
    }

    @Transactional
    public void applyBalanceDelta(Account account, TransactionType type, BigDecimal amount, boolean reverse) {
        if (account == null || amount == null) return;
        BigDecimal signedDelta = (type == TransactionType.INCOME) ? amount : amount.negate();
        if (reverse) {
            signedDelta = signedDelta.negate();
        }
        account.setBalance(account.getBalance().add(signedDelta));
        accountRepository.save(account);
    }

    private void clearDefaultForUser(Long userId) {
        List<Account> existing = accountRepository.findByUserIdOrderByIsDefaultDescNameAsc(userId);
        for (Account acc : existing) {
            if (acc.isDefault()) {
                acc.setDefault(false);
                accountRepository.save(acc);
            }
        }
    }

    private AccountResponse mapToResponse(Account a, Long userId) {
        long count = transactionRepository.countByAccountIdAndUserId(a.getId(), userId);
        return new AccountResponse(
                a.getId(),
                a.getName(),
                a.getType(),
                a.getBalance(),
                a.getCurrency(),
                a.getColor(),
                a.getIcon(),
                a.isDefault(),
                count,
                a.getUpdatedAt()
        );
    }
}
