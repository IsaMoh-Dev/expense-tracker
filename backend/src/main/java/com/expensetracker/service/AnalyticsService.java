package com.expensetracker.service;

import com.expensetracker.dto.AnalyticsDtos.*;
import com.expensetracker.dto.BudgetDtos;
import com.expensetracker.dto.RecurringDtos;
import com.expensetracker.dto.TransactionDtos;
import com.expensetracker.model.Category;
import com.expensetracker.model.TransactionType;
import com.expensetracker.repository.AccountRepository;
import com.expensetracker.repository.RecurringTransactionRepository;
import com.expensetracker.repository.TransactionRepository;
import com.expensetracker.security.CurrentUserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.Month;
import java.time.format.TextStyle;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class AnalyticsService {

    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final RecurringTransactionRepository recurringRepository;
    private final BudgetService budgetService;
    private final TransactionService transactionService;
    private final RecurringService recurringService;
    private final CurrentUserService currentUserService;

    public AnalyticsService(
            TransactionRepository transactionRepository,
            AccountRepository accountRepository,
            RecurringTransactionRepository recurringRepository,
            BudgetService budgetService,
            TransactionService transactionService,
            RecurringService recurringService,
            CurrentUserService currentUserService) {
        this.transactionRepository = transactionRepository;
        this.accountRepository = accountRepository;
        this.recurringRepository = recurringRepository;
        this.budgetService = budgetService;
        this.transactionService = transactionService;
        this.recurringService = recurringService;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public AnalyticsOverviewResponse getOverview(LocalDate startDate, LocalDate endDate, int year) {
        Long userId = currentUserService.getCurrentUserId();

        BigDecimal totalBalance = accountRepository.sumBalanceByUserId(userId);
        BigDecimal periodIncome = transactionRepository.sumAmountByUserAndTypeAndDateBetween(
                userId, TransactionType.INCOME, startDate, endDate);
        BigDecimal periodExpense = transactionRepository.sumAmountByUserAndTypeAndDateBetween(
                userId, TransactionType.EXPENSE, startDate, endDate);

        BigDecimal netSavings = periodIncome.subtract(periodExpense);
        double savingsRatePct = periodIncome.compareTo(BigDecimal.ZERO) > 0
                ? netSavings.divide(periodIncome, 4, RoundingMode.HALF_UP)
                        .multiply(BigDecimal.valueOf(100)).doubleValue()
                : 0.0;
        savingsRatePct = Math.round(savingsRatePct * 10.0) / 10.0;

        // Period-over-period delta
        long days = Math.max(1, ChronoUnit.DAYS.between(startDate, endDate) + 1);
        LocalDate prevEnd = startDate.minusDays(1);
        LocalDate prevStart = prevEnd.minusDays(days - 1);

        BigDecimal prevIncome = transactionRepository.sumAmountByUserAndTypeAndDateBetween(
                userId, TransactionType.INCOME, prevStart, prevEnd);
        BigDecimal prevExpense = transactionRepository.sumAmountByUserAndTypeAndDateBetween(
                userId, TransactionType.EXPENSE, prevStart, prevEnd);

        Double incomeChangePct = calcChangePct(periodIncome, prevIncome);
        Double expenseChangePct = calcChangePct(periodExpense, prevExpense);

        long expenseCount = transactionRepository.countByUserAndTypeAndDateBetween(
                userId, TransactionType.EXPENSE, startDate, endDate);
        long incomeCount = transactionRepository.countByUserAndTypeAndDateBetween(
                userId, TransactionType.INCOME, startDate, endDate);
        BigDecimal averageExpense = expenseCount > 0
                ? periodExpense.divide(BigDecimal.valueOf(expenseCount), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        List<CategoryBreakdownDto> categoryBreakdowns = buildCategoryBreakdowns(userId, startDate, endDate, periodExpense);
        List<MonthlyCashflowDto> monthlyCashflow = buildMonthlyCashflow(userId, year);
        List<DailyPointDto> dailyTrend = buildDailyTrend(userId, startDate, endDate);

        LocalDate budgetRef = endDate;
        List<BudgetDtos.BudgetResponse> budgetHealth = budgetService.getBudgetsForUserAndPeriod(
                userId, budgetRef.getMonthValue(), budgetRef.getYear());

        List<TransactionDtos.TransactionResponse> recentTransactions = transactionRepository
                .findTop6ByUserIdOrderByDateDescCreatedAtDesc(userId)
                .stream()
                .map(transactionService::mapToResponse)
                .toList();

        List<RecurringDtos.RecurringResponse> upcomingRecurring = recurringRepository
                .findTop5ByUserIdAndActiveTrueOrderByNextRunDateAsc(userId)
                .stream()
                .map(recurringService::mapToResponse)
                .toList();

        return new AnalyticsOverviewResponse(
                totalBalance,
                periodIncome,
                periodExpense,
                netSavings,
                savingsRatePct,
                incomeChangePct,
                expenseChangePct,
                expenseCount + incomeCount,
                averageExpense,
                categoryBreakdowns,
                monthlyCashflow,
                dailyTrend,
                budgetHealth,
                recentTransactions,
                upcomingRecurring
        );
    }

    private Double calcChangePct(BigDecimal current, BigDecimal previous) {
        if (previous == null || previous.compareTo(BigDecimal.ZERO) == 0) {
            return null;
        }
        double pct = current.subtract(previous)
                .divide(previous, 4, RoundingMode.HALF_UP)
                .multiply(BigDecimal.valueOf(100))
                .doubleValue();
        return Math.round(pct * 10.0) / 10.0;
    }

    private List<CategoryBreakdownDto> buildCategoryBreakdowns(
            Long userId, LocalDate startDate, LocalDate endDate, BigDecimal totalExpense) {
        List<Object[]> rows = transactionRepository.sumByCategoryAndUserAndTypeAndDateBetween(
                userId, TransactionType.EXPENSE, startDate, endDate);
        List<CategoryBreakdownDto> list = new ArrayList<>();
        for (Object[] row : rows) {
            Category cat = (Category) row[0];
            BigDecimal total = (BigDecimal) row[1];
            long count = ((Number) row[2]).longValue();
            double pct = totalExpense.compareTo(BigDecimal.ZERO) > 0
                    ? total.divide(totalExpense, 4, RoundingMode.HALF_UP)
                            .multiply(BigDecimal.valueOf(100)).doubleValue()
                    : 0.0;
            list.add(new CategoryBreakdownDto(
                    cat.getId(),
                    cat.getName(),
                    cat.getColor(),
                    cat.getIcon(),
                    total,
                    count,
                    Math.round(pct * 10.0) / 10.0
            ));
        }
        return list;
    }

    private List<MonthlyCashflowDto> buildMonthlyCashflow(Long userId, int year) {
        Map<Integer, BigDecimal> incomeByMonth = new HashMap<>();
        Map<Integer, BigDecimal> expenseByMonth = new HashMap<>();

        for (Object[] row : transactionRepository.sumMonthlyByUserAndYear(userId, year)) {
            int month = ((Number) row[0]).intValue();
            TransactionType type = TransactionType.valueOf(row[1].toString());
            BigDecimal amount = (BigDecimal) row[2];
            if (type == TransactionType.INCOME) {
                incomeByMonth.put(month, amount);
            } else {
                expenseByMonth.put(month, amount);
            }
        }

        List<MonthlyCashflowDto> result = new ArrayList<>(12);
        for (int m = 1; m <= 12; m++) {
            BigDecimal inc = incomeByMonth.getOrDefault(m, BigDecimal.ZERO);
            BigDecimal exp = expenseByMonth.getOrDefault(m, BigDecimal.ZERO);
            String name = Month.of(m).getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            result.add(new MonthlyCashflowDto(m, name, inc, exp, inc.subtract(exp)));
        }
        return result;
    }

    private List<DailyPointDto> buildDailyTrend(Long userId, LocalDate startDate, LocalDate endDate) {
        Map<LocalDate, BigDecimal> expMap = new HashMap<>();
        Map<LocalDate, BigDecimal> incMap = new HashMap<>();

        for (Object[] row : transactionRepository.sumDailyByUserAndTypeAndDateBetween(
                userId, TransactionType.EXPENSE, startDate, endDate)) {
            expMap.put((LocalDate) row[0], (BigDecimal) row[1]);
        }
        for (Object[] row : transactionRepository.sumDailyByUserAndTypeAndDateBetween(
                userId, TransactionType.INCOME, startDate, endDate)) {
            incMap.put((LocalDate) row[0], (BigDecimal) row[1]);
        }

        long span = ChronoUnit.DAYS.between(startDate, endDate);
        List<DailyPointDto> points = new ArrayList<>();
        if (span <= 62) {
            for (LocalDate d = startDate; !d.isAfter(endDate); d = d.plusDays(1)) {
                points.add(new DailyPointDto(d, expMap.getOrDefault(d, BigDecimal.ZERO), incMap.getOrDefault(d, BigDecimal.ZERO)));
            }
        } else {
            TreeSet<LocalDate> dates = new TreeSet<>();
            dates.addAll(expMap.keySet());
            dates.addAll(incMap.keySet());
            for (LocalDate d : dates) {
                points.add(new DailyPointDto(d, expMap.getOrDefault(d, BigDecimal.ZERO), incMap.getOrDefault(d, BigDecimal.ZERO)));
            }
        }
        return points;
    }
}
