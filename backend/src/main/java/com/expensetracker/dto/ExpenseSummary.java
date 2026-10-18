package com.expensetracker.dto;

import java.math.BigDecimal;
import java.util.List;

public class ExpenseSummary {

    private BigDecimal totalAmount;
    private long expenseCount;
    private BigDecimal averageAmount;
    private List<CategoryBreakdown> categoryBreakdowns;
    private List<MonthlyTotal> monthlyTotals;

    public ExpenseSummary() {}

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }

    public long getExpenseCount() { return expenseCount; }
    public void setExpenseCount(long expenseCount) { this.expenseCount = expenseCount; }

    public BigDecimal getAverageAmount() { return averageAmount; }
    public void setAverageAmount(BigDecimal averageAmount) { this.averageAmount = averageAmount; }

    public List<CategoryBreakdown> getCategoryBreakdowns() { return categoryBreakdowns; }
    public void setCategoryBreakdowns(List<CategoryBreakdown> categoryBreakdowns) { this.categoryBreakdowns = categoryBreakdowns; }

    public List<MonthlyTotal> getMonthlyTotals() { return monthlyTotals; }
    public void setMonthlyTotals(List<MonthlyTotal> monthlyTotals) { this.monthlyTotals = monthlyTotals; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final ExpenseSummary s = new ExpenseSummary();

        public Builder totalAmount(BigDecimal v) { s.totalAmount = v; return this; }
        public Builder expenseCount(long v) { s.expenseCount = v; return this; }
        public Builder averageAmount(BigDecimal v) { s.averageAmount = v; return this; }
        public Builder categoryBreakdowns(List<CategoryBreakdown> v) { s.categoryBreakdowns = v; return this; }
        public Builder monthlyTotals(List<MonthlyTotal> v) { s.monthlyTotals = v; return this; }

        public ExpenseSummary build() { return s; }
    }

    // ── Inner class: CategoryBreakdown ───────────────────────
    public static class CategoryBreakdown {
        private Long categoryId;
        private String categoryName;
        private String categoryColor;
        private BigDecimal total;
        private double percentage;

        public CategoryBreakdown() {}

        public Long getCategoryId() { return categoryId; }
        public void setCategoryId(Long categoryId) { this.categoryId = categoryId; }

        public String getCategoryName() { return categoryName; }
        public void setCategoryName(String categoryName) { this.categoryName = categoryName; }

        public String getCategoryColor() { return categoryColor; }
        public void setCategoryColor(String categoryColor) { this.categoryColor = categoryColor; }

        public BigDecimal getTotal() { return total; }
        public void setTotal(BigDecimal total) { this.total = total; }

        public double getPercentage() { return percentage; }
        public void setPercentage(double percentage) { this.percentage = percentage; }

        public static Builder builder() { return new Builder(); }

        public static class Builder {
            private final CategoryBreakdown b = new CategoryBreakdown();

            public Builder categoryId(Long v) { b.categoryId = v; return this; }
            public Builder categoryName(String v) { b.categoryName = v; return this; }
            public Builder categoryColor(String v) { b.categoryColor = v; return this; }
            public Builder total(BigDecimal v) { b.total = v; return this; }
            public Builder percentage(double v) { b.percentage = v; return this; }

            public CategoryBreakdown build() { return b; }
        }
    }

    // ── Inner class: MonthlyTotal ────────────────────────────
    public static class MonthlyTotal {
        private int month;
        private String monthName;
        private BigDecimal total;

        public MonthlyTotal() {}

        public int getMonth() { return month; }
        public void setMonth(int month) { this.month = month; }

        public String getMonthName() { return monthName; }
        public void setMonthName(String monthName) { this.monthName = monthName; }

        public BigDecimal getTotal() { return total; }
        public void setTotal(BigDecimal total) { this.total = total; }

        public static Builder builder() { return new Builder(); }

        public static class Builder {
            private final MonthlyTotal m = new MonthlyTotal();

            public Builder month(int v) { m.month = v; return this; }
            public Builder monthName(String v) { m.monthName = v; return this; }
            public Builder total(BigDecimal v) { m.total = v; return this; }

            public MonthlyTotal build() { return m; }
        }
    }
}
