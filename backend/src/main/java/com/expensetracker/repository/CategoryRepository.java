package com.expensetracker.repository;

import com.expensetracker.model.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * REPOSITORY INTERFACE — the Data Access Layer for Category.
 *
 * HOW THIS WORKS (the magic of Spring Data JPA):
 *
 * We extend JpaRepository<Category, Long> where:
 *   - Category → the Entity this repository manages
 *   - Long     → the type of the primary key (id field)
 *
 * By extending JpaRepository, we get ALL of these methods for FREE
 * without writing a single line of SQL:
 *
 *   save(entity)           → INSERT or UPDATE (JPA decides based on ID)
 *   findById(id)           → SELECT * FROM categories WHERE id = ?
 *   findAll()              → SELECT * FROM categories
 *   deleteById(id)         → DELETE FROM categories WHERE id = ?
 *   existsById(id)         → SELECT COUNT(*) ... (returns boolean)
 *   count()                → SELECT COUNT(*) FROM categories
 *   ... and more
 *
 * Spring Data JPA automatically creates a PROXY CLASS that implements
 * this interface at runtime — you never write the implementation.
 *
 * @Repository → marks this as a Spring-managed bean so it can be
 *               @Autowired / injected into service classes.
 *               (Actually optional with JpaRepository, but good practice
 *               for clarity and enables Spring's exception translation.)
 */
@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {

    /**
     * DERIVED QUERY METHOD — find by name (case-insensitive).
     *
     * Spring Data JPA reads the method name and auto-generates the SQL:
     *   findBy          → SELECT ... WHERE
     *   Name            → name column
     *   IgnoreCase      → LOWER(name) = LOWER(?)
     *
     * Generated SQL: SELECT * FROM categories WHERE LOWER(name) = LOWER(?)
     *
     * Returns Optional<Category> — a container that either holds a Category
     * or is empty. Forces callers to handle the "not found" case explicitly.
     * This is safer than returning null (avoids NullPointerExceptions).
     */
    Optional<Category> findByNameIgnoreCase(String name);

    /**
     * Check if a category name already exists (for validation).
     *
     * Method name breakdown:
     *   existsBy    → SELECT COUNT(*) > 0
     *   Name        → name column
     *   IgnoreCase  → case-insensitive comparison
     *
     * Generated SQL: SELECT COUNT(*) > 0 FROM categories WHERE LOWER(name) = LOWER(?)
     */
    boolean existsByNameIgnoreCase(String name);
}
