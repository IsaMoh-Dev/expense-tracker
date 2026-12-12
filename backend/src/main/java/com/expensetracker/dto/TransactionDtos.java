package com.expensetracker.dto;

import com.expensetracker.model.TransactionType;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class TransactionDtos {

    private TransactionDtos() {}

    public record TransactionRequest(
            @NotNull(message = "Transaction type is required")
            TransactionType type,

            @NotNull(message = "Amount is required")
            @DecimalMin(value = "0.01", message = "Amount must be greater than 0")
            @Digits(integer = 10, fraction = 2, message = "Amount can have at most 2 decimal places")
            BigDecimal amount,

            @NotBlank(message = "Description is required")
            @Size(min = 2, max = 255, message = "Description must be between 2 and 255 characters")
            String description,

            @Size(max = 120)
            String merchant,

            @NotNull(message = "Date is required")
            LocalDate date,

            @Size(max = 40)
            String paymentMethod,

            @Size(max = 255)
            String tags,

            String notes,

            @NotNull(message = "Category is required")
            Long categoryId,

            Long accountId
    ) {}

    public record TransactionResponse(
            Long id,
            TransactionType type,
            BigDecimal amount,
            String description,
            String merchant,
            LocalDate date,
            String paymentMethod,
            String tags,
            String notes,
            Long categoryId,
            String categoryName,
            String categoryColor,
            String categoryIcon,
            Long accountId,
            String accountName,
            String accountIcon,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}

    public record PagedTransactionResponse(
            List<TransactionResponse> items,
            int page,
            int size,
            long totalElements,
            int totalPages,
            BigDecimal totalIncome,
            BigDecimal totalExpense
    ) {}
}
