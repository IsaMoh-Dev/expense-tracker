package com.expensetracker.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class ExpenseResponse {
    private Long id;
    private BigDecimal amount;
    private String description;
    private LocalDate date;
    private String notes;
    private Long categoryId;
    private String categoryName;
    private String categoryColor;
    private String categoryIcon;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public ExpenseResponse() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public Long getCategoryId() { return categoryId; }
    public void setCategoryId(Long categoryId) { this.categoryId = categoryId; }

    public String getCategoryName() { return categoryName; }
    public void setCategoryName(String categoryName) { this.categoryName = categoryName; }

    public String getCategoryColor() { return categoryColor; }
    public void setCategoryColor(String categoryColor) { this.categoryColor = categoryColor; }

    public String getCategoryIcon() { return categoryIcon; }
    public void setCategoryIcon(String categoryIcon) { this.categoryIcon = categoryIcon; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private final ExpenseResponse r = new ExpenseResponse();

        public Builder id(Long id) { r.id = id; return this; }
        public Builder amount(BigDecimal amount) { r.amount = amount; return this; }
        public Builder description(String description) { r.description = description; return this; }
        public Builder date(LocalDate date) { r.date = date; return this; }
        public Builder notes(String notes) { r.notes = notes; return this; }
        public Builder categoryId(Long categoryId) { r.categoryId = categoryId; return this; }
        public Builder categoryName(String categoryName) { r.categoryName = categoryName; return this; }
        public Builder categoryColor(String categoryColor) { r.categoryColor = categoryColor; return this; }
        public Builder categoryIcon(String categoryIcon) { r.categoryIcon = categoryIcon; return this; }
        public Builder createdAt(LocalDateTime createdAt) { r.createdAt = createdAt; return this; }
        public Builder updatedAt(LocalDateTime updatedAt) { r.updatedAt = updatedAt; return this; }

        public ExpenseResponse build() { return r; }
    }
}
