package com.expensetracker.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120, message = "Full name must be between 2 and 120 characters")
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Please enter a valid email address")
            String email,

            @NotBlank(message = "Password is required")
            @Size(min = 6, max = 100, message = "Password must be at least 6 characters")
            String password,

            @Size(min = 3, max = 10)
            String currency
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Please enter a valid email address")
            String email,

            @NotBlank(message = "Password is required")
            String password
    ) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120)
            String fullName,

            @NotBlank(message = "Currency is required")
            @Size(min = 3, max = 10)
            String currency,

            @DecimalMin(value = "0.00", message = "Monthly income goal cannot be negative")
            BigDecimal monthlyIncomeGoal,

            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Invalid hex color")
            String avatarColor
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required")
            String currentPassword,

            @NotBlank(message = "New password is required")
            @Size(min = 6, max = 100, message = "New password must be at least 6 characters")
            String newPassword
    ) {}

    public record UserProfileResponse(
            Long id,
            String fullName,
            String email,
            String currency,
            BigDecimal monthlyIncomeGoal,
            String avatarColor,
            LocalDateTime createdAt
    ) {}

    public record AuthResponse(
            String token,
            String tokenType,
            long expiresInMs,
            UserProfileResponse user
    ) {}
}
