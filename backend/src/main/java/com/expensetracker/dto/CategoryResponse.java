package com.expensetracker.dto;

public class CategoryResponse {
    private Long id;
    private String name;
    private String color;
    private String icon;
    private int expenseCount;

    public CategoryResponse() {}

    public CategoryResponse(Long id, String name, String color, String icon, int expenseCount) {
        this.id = id;
        this.name = name;
        this.color = color;
        this.icon = icon;
        this.expenseCount = expenseCount;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }

    public String getIcon() { return icon; }
    public void setIcon(String icon) { this.icon = icon; }

    public int getExpenseCount() { return expenseCount; }
    public void setExpenseCount(int expenseCount) { this.expenseCount = expenseCount; }

    public static Builder builder() { return new Builder(); }

    public static class Builder {
        private Long id;
        private String name;
        private String color;
        private String icon;
        private int expenseCount;

        public Builder id(Long id) { this.id = id; return this; }
        public Builder name(String name) { this.name = name; return this; }
        public Builder color(String color) { this.color = color; return this; }
        public Builder icon(String icon) { this.icon = icon; return this; }
        public Builder expenseCount(int expenseCount) { this.expenseCount = expenseCount; return this; }

        public CategoryResponse build() {
            return new CategoryResponse(id, name, color, icon, expenseCount);
        }
    }
}
