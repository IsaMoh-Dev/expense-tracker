package com.expensetracker.service;

import com.expensetracker.dto.ExpenseRequest;
import com.expensetracker.dto.ExpenseResponse;
import com.expensetracker.dto.ExpenseSummary;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.model.Category;
import com.expensetracker.model.Expense;
import com.expensetracker.repository.CategoryRepository;
import com.expensetracker.repository.ExpenseRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.Month;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ExpenseService {

    private static final Logger log = LoggerFactory.getLogger(ExpenseService.class);

    private final ExpenseRepository expenseRepository;
    private final CategoryRepository categoryRepository;

    public ExpenseService(ExpenseRepository expenseRepository,
                          CategoryRepository categoryRepository) {
        this.expenseRepository = expenseRepository;
        this.categoryRepository = categoryRepository;
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> getAllExpenses() {
        return expenseRepository.findAllOrderByDateDesc()
                .stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ExpenseResponse getExpenseById(Long id) {
        return mapToResponse(expenseRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.forExpense(id)));
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> getExpenses(Long categoryId, LocalDate startDate, LocalDate endDate) {
        List<Expense> expenses;
        boolean hasCat  = categoryId != null;
        boolean hasDate = startDate != null && endDate != null;

        if (hasCat && hasDate) {
            expenses = expenseRepository.findByCategoryIdAndDateBetweenOrderByDateDesc(categoryId, startDate, endDate);
        } else if (hasCat) {
            expenses = expenseRepository.findByCategoryIdOrderByDateDesc(categoryId);
        } else if (hasDate) {
            expenses = expenseRepository.findByDateBetweenOrderByDateDesc(startDate, endDate);
        } else {
            expenses = expenseRepository.findAllOrderByDateDesc();
        }
        return expenses.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> searchExpenses(String keyword) {
        return expenseRepository.findByDescriptionContainingIgnoreCaseOrderByDateDesc(keyword)
                .stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional
    public ExpenseResponse createExpense(ExpenseRequest request) {
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> ResourceNotFoundException.forCategory(request.getCategoryId()));
        Expense expense = Expense.builder()
                .amount(request.getAmount())
                .description(request.getDescription().trim())
                .date(request.getDate())
                .notes(request.getNotes())
                .category(category)
                .build();
        return mapToResponse(expenseRepository.save(expense));
    }

    @Transactional
    public ExpenseResponse updateExpense(Long id, ExpenseRequest request) {
        Expense expense = expenseRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.forExpense(id));
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> ResourceNotFoundException.forCategory(request.getCategoryId()));
        expense.setAmount(request.getAmount());
        expense.setDescription(request.getDescription().trim());
        expense.setDate(request.getDate());
        expense.setNotes(request.getNotes());
        expense.setCategory(category);
        return mapToResponse(expenseRepository.save(expense));
    }

    @Transactional
    public void deleteExpense(Long id) {
        if (!expenseRepository.existsById(id)) throw ResourceNotFoundException.forExpense(id);
        expenseRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public ExpenseSummary getSummary(LocalDate startDate, LocalDate endDate, int year) {
        BigDecimal totalAmount = expenseRepository.sumAmountByDateBetween(startDate, endDate);
        if (totalAmount == null) totalAmount = BigDecimal.ZERO;

        long expenseCount = expenseRepository.findByDateBetweenOrderByDateDesc(startDate, endDate).size();

        BigDecimal averageAmount = expenseCount > 0
                ? totalAmount.divide(BigDecimal.valueOf(expenseCount), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        List<Object[]> catData = expenseRepository.sumAmountByCategoryAndDateBetween(startDate, endDate);
        List<ExpenseSummary.CategoryBreakdown> breakdowns = buildCategoryBreakdowns(catData, totalAmount);

        List<Object[]> monthData = expenseRepository.sumAmountByMonthForYear(year);
        List<ExpenseSummary.MonthlyTotal> monthlyTotals = buildMonthlyTotals(monthData);

        return ExpenseSummary.builder()
                .totalAmount(totalAmount)
                .expenseCount(expenseCount)
                .averageAmount(averageAmount)
                .categoryBreakdowns(breakdowns)
                .monthlyTotals(monthlyTotals)
                .build();
    }

    private ExpenseResponse mapToResponse(Expense e) {
        return ExpenseResponse.builder()
                .id(e.getId())
                .amount(e.getAmount())
                .description(e.getDescription())
                .date(e.getDate())
                .notes(e.getNotes())
                .categoryId(e.getCategory().getId())
                .categoryName(e.getCategory().getName())
                .categoryColor(e.getCategory().getColor())
                .categoryIcon(e.getCategory().getIcon())
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }

    private List<ExpenseSummary.CategoryBreakdown> buildCategoryBreakdowns(
            List<Object[]> rows, BigDecimal total) {
        List<ExpenseSummary.CategoryBreakdown> result = new ArrayList<>();
        for (Object[] row : rows) {
            Category cat = (Category) row[0];
            BigDecimal catTotal = (BigDecimal) row[1];
            double pct = total.compareTo(BigDecimal.ZERO) == 0 ? 0.0
                    : catTotal.divide(total, 4, RoundingMode.HALF_UP)
                               .multiply(BigDecimal.valueOf(100)).doubleValue();
            result.add(ExpenseSummary.CategoryBreakdown.builder()
                    .categoryId(cat.getId())
                    .categoryName(cat.getName())
                    .categoryColor(cat.getColor())
                    .total(catTotal)
                    .percentage(Math.round(pct * 10.0) / 10.0)
                    .build());
        }
        return result;
    }

    private List<ExpenseSummary.MonthlyTotal> buildMonthlyTotals(List<Object[]> rows) {
        List<ExpenseSummary.MonthlyTotal> result = new ArrayList<>();
        for (Object[] row : rows) {
            int month = ((Number) row[0]).intValue();
            BigDecimal total = (BigDecimal) row[1];
            String monthName = Month.of(month).getDisplayName(
                    java.time.format.TextStyle.FULL, java.util.Locale.ENGLISH);
            result.add(ExpenseSummary.MonthlyTotal.builder()
                    .month(month).monthName(monthName).total(total).build());
        }
        return result;
    }
}
