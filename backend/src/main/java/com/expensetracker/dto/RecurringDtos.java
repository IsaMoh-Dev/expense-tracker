package com.expensetracker.dto;

import com.expensetracker.model.RecurrenceFrequency;
import com.expensetracker.model.TransactionType;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public final class RecurringDtos {

    private RecurringDtos() {}

    public record RecurringRequest(
            @NotNull(message = "Type is required")
            TransactionType type,

            @NotNull(message = "Amount is required")
            @DecimalMin(value = "0.01", message = "Amount must be greater than 0")
            BigDecimal amount,

            @NotBlank(message = "Description is required")
            @Size(min = 2, max = 255)
            String description,

            @Size(max = 120)
            String merchant,

            @NotNull(message = "Frequency is required")
            RecurrenceFrequency frequency,

            @NotNull(message = "Next run date is required")
            LocalDate nextRunDate,

            @NotNull(message = "Category is required")
            Long categoryId,

            Long accountId,
            Boolean active,
            String notes
    ) {}

    public record RecurringResponse(
            Long id,
            TransactionType type,
            BigDecimal amount,
            String description,
            String merchant,
            RecurrenceFrequency frequency,
            LocalDate nextRunDate,
            LocalDate lastRunDate,
            boolean active,
            String notes,
            Long categoryId,
            String categoryName,
            String categoryColor,
            String categoryIcon,
            Long accountId,
            String accountName
    ) {}
}
