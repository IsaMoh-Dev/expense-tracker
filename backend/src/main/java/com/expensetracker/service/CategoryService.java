package com.expensetracker.service;

import com.expensetracker.dto.CategoryRequest;
import com.expensetracker.dto.CategoryResponse;
import com.expensetracker.exception.DuplicateResourceException;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.model.Category;
import com.expensetracker.model.TransactionType;
import com.expensetracker.model.User;
import com.expensetracker.repository.CategoryRepository;
import com.expensetracker.repository.TransactionRepository;
import com.expensetracker.security.CurrentUserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final TransactionRepository transactionRepository;
    private final CurrentUserService currentUserService;

    public CategoryService(
            CategoryRepository categoryRepository,
            TransactionRepository transactionRepository,
            CurrentUserService currentUserService) {
        this.categoryRepository = categoryRepository;
        this.transactionRepository = transactionRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getCategories(TransactionType type) {
        Long userId = currentUserService.getCurrentUserId();
        List<Category> list = (type != null)
                ? categoryRepository.findByUserIdAndTypeOrderByNameAsc(userId, type)
                : categoryRepository.findByUserIdOrderByTypeAscNameAsc(userId);
        return list.stream().map(c -> mapToResponse(c, userId)).toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponse getCategoryById(Long id) {
        Long userId = currentUserService.getCurrentUserId();
        Category category = categoryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ResourceNotFoundException.forCategory(id));
        return mapToResponse(category, userId);
    }

    @Transactional
    public CategoryResponse createCategory(CategoryRequest request) {
        User user = currentUserService.getCurrentUser();
        TransactionType type = request.type() != null ? request.type() : TransactionType.EXPENSE;
        String name = request.name().trim();

        if (categoryRepository.existsByUserIdAndNameIgnoreCaseAndType(user.getId(), name, type)) {
            throw new DuplicateResourceException("Category already exists: " + name);
        }

        Category category = new Category();
        category.setUser(user);
        category.setName(name);
        category.setType(type);
        category.setColor(request.color() != null ? request.color() : "#6366f1");
        category.setIcon(request.icon() != null && !request.icon().isBlank() ? request.icon().trim() : "🏷️");
        category.setDescription(request.description());

        return mapToResponse(categoryRepository.save(category), user.getId());
    }

    @Transactional
    public CategoryResponse updateCategory(Long id, CategoryRequest request) {
        Long userId = currentUserService.getCurrentUserId();
        Category category = categoryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ResourceNotFoundException.forCategory(id));

        TransactionType newType = request.type() != null ? request.type() : category.getType();
        String newName = request.name().trim();

        boolean changedIdentity = !category.getName().equalsIgnoreCase(newName) || category.getType() != newType;
        if (changedIdentity && categoryRepository.existsByUserIdAndNameIgnoreCaseAndType(userId, newName, newType)) {
            throw new DuplicateResourceException("Category already exists: " + newName);
        }

        category.setName(newName);
        category.setType(newType);
        if (request.color() != null) category.setColor(request.color());
        if (request.icon() != null) category.setIcon(request.icon().trim());
        category.setDescription(request.description());

        return mapToResponse(categoryRepository.save(category), userId);
    }

    @Transactional
    public void deleteCategory(Long id) {
        Long userId = currentUserService.getCurrentUserId();
        Category category = categoryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ResourceNotFoundException.forCategory(id));
        categoryRepository.delete(category);
    }

    private CategoryResponse mapToResponse(Category c, Long userId) {
        long count = transactionRepository.countByCategoryIdAndUserId(c.getId(), userId);
        return new CategoryResponse(
                c.getId(),
                c.getName(),
                c.getType(),
                c.getColor(),
                c.getIcon(),
                c.getDescription(),
                count
        );
    }
}
