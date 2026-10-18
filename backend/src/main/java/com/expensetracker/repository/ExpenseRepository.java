package com.expensetracker.repository;

import com.expensetracker.model.Expense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * REPOSITORY INTERFACE — Data Access Layer for Expense.
 *
 * This demonstrates THREE ways to query with Spring Data JPA:
 *
 *  1. DERIVED QUERY METHODS  — Spring reads the method name, generates SQL
 *  2. JPQL (@Query)          — You write the query in Java Persistence Query
 *                              Language (like SQL but uses class/field names)
 *  3. NATIVE SQL (@Query nativeQuery=true) — raw PostgreSQL SQL
 */
@Repository
public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    // =========================================================
    // 1. DERIVED QUERY METHODS (auto-generated from method name)
    // =========================================================

    /**
     * Find all expenses for a specific category.
     *
     * Method name decoded:
     *   findBy             → SELECT ... WHERE
     *   Category           → the 'category' field (which is a Category object)
     *   Id                 → navigate into category and use its 'id' field
     *
     * Generated SQL:
     *   SELECT e.* FROM expenses e
     *   JOIN categories c ON e.category_id = c.id
     *   WHERE c.id = ?
     *
     * OrderBy + Desc → adds ORDER BY date DESC (newest first)
     */
    List<Expense> findByCategoryIdOrderByDateDesc(Long categoryId);

    /**
     * Find all expenses within a date range.
     *
     * Between → WHERE date >= ? AND date <= ?
     * OrderByDateDesc → ORDER BY date DESC
     *
     * Generated SQL:
     *   SELECT * FROM expenses WHERE date BETWEEN ? AND ? ORDER BY date DESC
     */
    List<Expense> findByDateBetweenOrderByDateDesc(LocalDate startDate, LocalDate endDate);

    /**
     * Find expenses for a specific category within a date range.
     * Combines two conditions with AND.
     *
     * Generated SQL:
     *   SELECT * FROM expenses
     *   WHERE category_id = ?
     *   AND date BETWEEN ? AND ?
     *   ORDER BY date DESC
     */
    List<Expense> findByCategoryIdAndDateBetweenOrderByDateDesc(
            Long categoryId,
            LocalDate startDate,
            LocalDate endDate
    );

    /**
     * Find expenses whose description contains a search term.
     * ContainingIgnoreCase → WHERE LOWER(description) LIKE LOWER('%?%')
     */
    List<Expense> findByDescriptionContainingIgnoreCaseOrderByDateDesc(String keyword);

    // =========================================================
    // 2. JPQL QUERIES — written in Java object language
    //    "e" is an alias for the Expense entity
    //    "e.category" navigates the relationship (JPA handles the JOIN)
    // =========================================================

    /**
     * Get total spending for a date range.
     *
     * JPQL uses class names (Expense) and field names (amount, date)
     * NOT table/column names. JPA translates to SQL automatically.
     *
     * SUM(e.amount) → PostgreSQL SUM() aggregate function
     * :startDate / :endDate → named parameters (matched by @Param)
     */
    @Query("SELECT SUM(e.amount) FROM Expense e WHERE e.date BETWEEN :startDate AND :endDate")
    BigDecimal sumAmountByDateBetween(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    /**
     * Get total spending per category for a date range.
     * Returns a List of Object[] arrays where:
     *   index 0 → Category object
     *   index 1 → BigDecimal sum
     *
     * We'll map these to a DTO in the service layer.
     * GROUP BY groups all expenses with the same category together.
     */
    @Query("SELECT e.category, SUM(e.amount) FROM Expense e " +
           "WHERE e.date BETWEEN :startDate AND :endDate " +
           "GROUP BY e.category " +
           "ORDER BY SUM(e.amount) DESC")
    List<Object[]> sumAmountByCategoryAndDateBetween(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    /**
     * Get total spending per category (all time).
     * Useful for the dashboard pie chart.
     */
    @Query("SELECT e.category, SUM(e.amount) FROM Expense e " +
           "GROUP BY e.category " +
           "ORDER BY SUM(e.amount) DESC")
    List<Object[]> sumAmountByCategory();

    /**
     * Get monthly totals for a given year (for line/bar charts).
     *
     * FUNCTION('MONTH', e.date) → calls PostgreSQL EXTRACT(MONTH FROM date)
     * This returns rows like: [1, 250.00], [2, 180.50], [3, 320.00]
     * representing Jan=250, Feb=180.50, Mar=320.
     */
    // Native PostgreSQL query — EXTRACT works correctly on PostgreSQL DATE columns
    @Query(value = "SELECT EXTRACT(MONTH FROM date), SUM(amount) FROM expenses " +
                   "WHERE EXTRACT(YEAR FROM date) = :year " +
                   "GROUP BY EXTRACT(MONTH FROM date) " +
                   "ORDER BY EXTRACT(MONTH FROM date)",
           nativeQuery = true)
    List<Object[]> sumAmountByMonthForYear(@Param("year") int year);

    /**
     * Get all expenses ordered by date descending (newest first).
     * We could use findAll() + Sort but this is more explicit.
     */
    @Query("SELECT e FROM Expense e ORDER BY e.date DESC, e.createdAt DESC")
    List<Expense> findAllOrderByDateDesc();
}
