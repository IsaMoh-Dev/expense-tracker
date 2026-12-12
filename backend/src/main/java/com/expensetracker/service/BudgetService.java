package com.expensetracker.service;

import com.expensetracker.dto.BudgetDtos.*;
import com.expensetracker.exception.DuplicateResourceException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.model.Budget;
import com.expensetracker.model.Category;
import com.expensetracker.model.TransactionType;
import com.expensetracker.model.User;
import com.expensetracker.repository.BudgetRepository;
import com.expensetracker.repository.CategoryRepository;
import com.expensetracker.repository.TransactionRepository;
import com.expensetracker.security.CurrentUserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final CategoryRepository categoryRepository;
    private final TransactionRepository transactionRepository;
    private final CurrentUserService currentUserService;

    public BudgetService(
            BudgetRepository budgetRepository,
            CategoryRepository categoryRepository,
            TransactionRepository transactionRepository,
            CurrentUserService currentUserService) {
        this.budgetRepository = budgetRepository;
        this.categoryRepository = categoryRepository;
        this.transactionRepository = transactionRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public List<BudgetResponse> getBudgetsForPeriod(int month, int year) {
        Long userId = currentUserService.getCurrentUserId();
        return getBudgetsForUserAndPeriod(userId, month, year);
    }

    @Transactional(readOnly = true)
    public List<BudgetResponse> getBudgetsForUserAndPeriod(Long userId, int month, int year) {
        List<Budget> budgets = budgetRepository.findByUserIdAndMonthAndYearOrderByCategoryNameAsc(userId, month, year);
        if (budgets.isEmpty()) return List.of();

        YearMonth ym = YearMonth.of(year, month);
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();

        Map<Long, BigDecimal> spentMap = new HashMap<>();
        for (Object[] row : transactionRepository.sumCategoryTotalsByDateBetween(userId, TransactionType.EXPENSE, start, end)) {
            Long catId = ((Number) row[0]).longValue();
            BigDecimal sum = (BigDecimal) row[1];
            spentMap.put(catId, sum);
        }

        return budgets.stream().map(b -> toResponse(b, spentMap.getOrDefault(b.getCategory().getId(), BigDecimal.ZERO))).toList();
    }

    @Transactional
    public BudgetResponse createBudget(BudgetRequest request) {
        User user = currentUserService.getCurrentUser();
        Category category = categoryRepository.findByIdAndUserId(request.categoryId(), user.getId())
                .orElseThrow(() -> ResourceNotFoundException.forCategory(request.categoryId()));

        if (budgetRepository.findByUserIdAndCategoryIdAndMonthAndYear(
                user.getId(), category.getId(), request.month(), request.year()).isPresent()) {
            throw new DuplicateResourceException("Budget already exists for " + category.getName() + " in this month");
        }

        Budget budget = new Budget();
        budget.setUser(user);
        budget.setCategory(category);
        budget.setAmountLimit(request.amountLimit());
        budget.setMonth(request.month());
        budget.setYear(request.year());
        budget.setAlertThresholdPct(request.alertThresholdPct() != null ? request.alertThresholdPct() : 80);

        Budget saved = budgetRepository.save(budget);
        return getBudgetsForUserAndPeriod(user.getId(), saved.getMonth(), saved.getYear())
                .stream()
                .filter(r -> r.id().equals(saved.getId()))
                .findFirst()
                .orElseThrow();
    }

    @Transactional
    public BudgetResponse updateBudget(Long id, BudgetRequest request) {
        Long userId = currentUserService.getCurrentUserId();
        Budget budget = budgetRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ResourceNotFoundException.forBudget(id));

        Category category = categoryRepository.findByIdAndUserId(request.categoryId(), userId)
                .orElseThrow(() -> ResourceNotFoundException.forCategory(request.categoryId()));

        budget.setCategory(category);
        budget.setAmountLimit(request.amountLimit());
        budget.setMonth(request.month());
        budget.setYear(request.year());
        if (request.alertThresholdPct() != null) {
            budget.setAlertThresholdPct(request.alertThresholdPct());
        }

        Budget saved = budgetRepository.save(budget);
        return getBudgetsForUserAndPeriod(userId, saved.getMonth(), saved.getYear())
                .stream()
                .filter(r -> r.id().equals(saved.getId()))
                .findFirst()
                .orElseThrow();
    }

    @Transactional
    public void deleteBudget(Long id) {
        Long userId = currentUserService.getCurrentUserId();
        Budget budget = budgetRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ResourceNotFoundException.forBudget(id));
        budgetRepository.delete(budget);
    }

    private BudgetResponse toResponse(Budget b, BigDecimal spent) {
        BigDecimal limit = b.getAmountLimit();
        BigDecimal remaining = limit.subtract(spent);
        double pct = limit.compareTo(BigDecimal.ZERO) > 0
                ? spent.divide(limit, 4, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100)).doubleValue()
                : 0.0;
        double roundedPct = Math.round(pct * 10.0) / 10.0;

        String status;
        if (spent.compareTo(limit) > 0) {
            status = "EXCEEDED";
        } else if (roundedPct >= b.getAlertThresholdPct()) {
            status = "WARNING";
        } else {
            status = "ON_TRACK";
        }

        return new BudgetResponse(
                b.getId(),
                b.getCategory().getId(),
                b.getCategory().getName(),
                b.getCategory().getColor(),
                b.getCategory().getIcon(),
                limit,
                spent,
                remaining,
                roundedPct,
                b.getMonth(),
                b.getYear(),
                b.getAlertThresholdPct(),
                status
        );
    }
}
