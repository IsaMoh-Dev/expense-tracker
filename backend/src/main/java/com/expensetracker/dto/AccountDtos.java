package com.expensetracker.dto;

import com.expensetracker.model.AccountType;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public final class AccountDtos {

    private AccountDtos() {}

    public record AccountRequest(
            @NotBlank(message = "Account name is required")
            @Size(min = 2, max = 100)
            String name,

            @NotNull(message = "Account type is required")
            AccountType type,

            @NotNull(message = "Initial balance is required")
            BigDecimal balance,

            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Color must be hex format #RRGGBB")
            String color,

            @Size(max = 50)
            String icon,

            Boolean isDefault
    ) {}

    public record AccountResponse(
            Long id,
            String name,
            AccountType type,
            BigDecimal balance,
            String currency,
            String color,
            String icon,
            boolean isDefault,
            long transactionCount,
            LocalDateTime updatedAt
    ) {}
}
