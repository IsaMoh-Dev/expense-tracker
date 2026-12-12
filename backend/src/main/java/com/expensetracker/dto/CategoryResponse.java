package com.expensetracker.dto;

import com.expensetracker.model.TransactionType;

public record CategoryResponse(
        Long id,
        String name,
        TransactionType type,
        String color,
        String icon,
        String description,
        long expenseCount
) {}
