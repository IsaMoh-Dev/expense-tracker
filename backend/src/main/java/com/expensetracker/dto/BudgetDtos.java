package com.expensetracker.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public final class BudgetDtos {

    private BudgetDtos() {}

    public record BudgetRequest(
            @NotNull(message = "Category is required")
            Long categoryId,

            @NotNull(message = "Budget limit is required")
            @DecimalMin(value = "1.00", message = "Budget limit must be at least 1.00")
            BigDecimal amountLimit,

            @Min(1) @Max(12)
            int month,

            @Min(2000) @Max(2100)
            int year,

            @Min(10) @Max(100)
            Integer alertThresholdPct
    ) {}

    public record BudgetResponse(
            Long id,
            Long categoryId,
            String categoryName,
            String categoryColor,
            String categoryIcon,
            BigDecimal amountLimit,
            BigDecimal spentAmount,
            BigDecimal remainingAmount,
            double percentageUsed,
            int month,
            int year,
            int alertThresholdPct,
            String status
    ) {}
}
