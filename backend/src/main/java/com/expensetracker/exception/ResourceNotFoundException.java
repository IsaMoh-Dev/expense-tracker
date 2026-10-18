package com.expensetracker.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * CUSTOM EXCEPTION — thrown when a requested resource doesn't exist.
 *
 * @ResponseStatus(HttpStatus.NOT_FOUND) → when this exception is thrown
 * and reaches the controller, Spring automatically returns HTTP 404.
 *
 * We extend RuntimeException (unchecked) so callers don't need
 * try-catch blocks — it propagates naturally up the call stack
 * and is caught by our global @ControllerAdvice handler.
 */
@ResponseStatus(HttpStatus.NOT_FOUND)
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }

    // Convenience factory methods for common use cases
    public static ResourceNotFoundException forCategory(Long id) {
        return new ResourceNotFoundException("Category not found with id: " + id);
    }

    public static ResourceNotFoundException forExpense(Long id) {
        return new ResourceNotFoundException("Expense not found with id: " + id);
    }
}
