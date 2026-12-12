package com.expensetracker.controller;

import com.expensetracker.dto.RecurringDtos.*;
import com.expensetracker.service.RecurringService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recurring")
public class RecurringController {

    private final RecurringService recurringService;

    public RecurringController(RecurringService recurringService) {
        this.recurringService = recurringService;
    }

    @GetMapping
    public ResponseEntity<List<RecurringResponse>> getRecurring() {
        return ResponseEntity.ok(recurringService.getAllRecurring());
    }

    @PostMapping
    public ResponseEntity<RecurringResponse> createRecurring(@Valid @RequestBody RecurringRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(recurringService.createRecurring(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<RecurringResponse> updateRecurring(
            @PathVariable Long id, @Valid @RequestBody RecurringRequest request) {
        return ResponseEntity.ok(recurringService.updateRecurring(id, request));
    }

    @PatchMapping("/{id}/toggle")
    public ResponseEntity<RecurringResponse> toggleRecurring(@PathVariable Long id) {
        return ResponseEntity.ok(recurringService.toggleActive(id));
    }

    @PostMapping("/{id}/run-now")
    public ResponseEntity<RecurringResponse> runNow(@PathVariable Long id) {
        return ResponseEntity.ok(recurringService.runNow(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRecurring(@PathVariable Long id) {
        recurringService.deleteRecurring(id);
        return ResponseEntity.noContent().build();
    }
}
