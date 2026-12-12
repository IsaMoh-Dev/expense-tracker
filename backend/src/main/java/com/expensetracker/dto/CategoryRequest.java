package com.expensetracker.dto;

import com.expensetracker.model.TransactionType;
import jakarta.validation.constraints.*;

public record CategoryRequest(
        @NotBlank(message = "Category name is required")
        @Size(min = 2, max = 100, message = "Category name must be between 2 and 100 characters")
        String name,

        TransactionType type,

        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Color must be hex format #RRGGBB")
        String color,

        @Size(max = 50)
        String icon,

        @Size(max = 255)
        String description
) {}
