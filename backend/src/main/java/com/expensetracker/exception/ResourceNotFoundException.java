package com.expensetracker.exception;

public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }

    public static ResourceNotFoundException forCategory(Long id) {
        return new ResourceNotFoundException("Category not found with id: " + id);
    }

    public static ResourceNotFoundException forTransaction(Long id) {
        return new ResourceNotFoundException("Transaction not found with id: " + id);
    }

    public static ResourceNotFoundException forAccount(Long id) {
        return new ResourceNotFoundException("Account not found with id: " + id);
    }

    public static ResourceNotFoundException forBudget(Long id) {
        return new ResourceNotFoundException("Budget not found with id: " + id);
    }

    public static ResourceNotFoundException forRecurring(Long id) {
        return new ResourceNotFoundException("Recurring rule not found with id: " + id);
    }

    public static ResourceNotFoundException forUser(String email) {
        return new ResourceNotFoundException("User not found: " + email);
    }
}
