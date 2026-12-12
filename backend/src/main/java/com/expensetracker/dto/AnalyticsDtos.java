package com.expensetracker.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class AnalyticsDtos {

    private AnalyticsDtos() {}

    public record CategoryBreakdownDto(
            Long categoryId,
            String categoryName,
            String categoryColor,
            String categoryIcon,
            BigDecimal total,
            long transactionCount,
            double percentage
    ) {}

    public record MonthlyCashflowDto(
            int month,
            String monthName,
            BigDecimal income,
            BigDecimal expense,
            BigDecimal net
    ) {}

    public record DailyPointDto(
            LocalDate date,
            BigDecimal expense,
            BigDecimal income
    ) {}

    public record AnalyticsOverviewResponse(
            BigDecimal totalBalance,
            BigDecimal periodIncome,
            BigDecimal periodExpense,
            BigDecimal netSavings,
            double savingsRatePct,
            Double incomeChangePct,
            Double expenseChangePct,
            long transactionCount,
            BigDecimal averageExpense,
            List<CategoryBreakdownDto> categoryBreakdowns,
            List<MonthlyCashflowDto> monthlyCashflow,
            List<DailyPointDto> dailyTrend,
            List<BudgetDtos.BudgetResponse> budgetHealth,
            List<TransactionDtos.TransactionResponse> recentTransactions,
            List<RecurringDtos.RecurringResponse> upcomingRecurring
    ) {}
}
