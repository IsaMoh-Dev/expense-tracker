package com.expensetracker.service;

import com.expensetracker.model.Account;
import com.expensetracker.model.AccountType;
import com.expensetracker.model.Category;
import com.expensetracker.model.TransactionType;
import com.expensetracker.model.User;
import com.expensetracker.repository.AccountRepository;
import com.expensetracker.repository.CategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class WorkspaceBootstrapService {

    private final CategoryRepository categoryRepository;
    private final AccountRepository accountRepository;

    public WorkspaceBootstrapService(CategoryRepository categoryRepository, AccountRepository accountRepository) {
        this.categoryRepository = categoryRepository;
        this.accountRepository = accountRepository;
    }

    @Transactional
    public void initializeDefaultsForUser(User user) {
        List<Category> defaults = List.of(
                buildCategory(user, "Food & Dining",    TransactionType.EXPENSE, "#ef4444", "utensils",    "Restaurants, cafes, and takeout"),
                buildCategory(user, "Groceries",        TransactionType.EXPENSE, "#10b981", "shopping",    "Supermarket and household supplies"),
                buildCategory(user, "Housing & Rent",   TransactionType.EXPENSE, "#6366f1", "home",        "Rent, mortgage, and property fees"),
                buildCategory(user, "Transport",        TransactionType.EXPENSE, "#3b82f6", "car",         "Fuel, transit, and rideshare"),
                buildCategory(user, "Utilities & Bills",TransactionType.EXPENSE, "#64748b", "zap",         "Electricity, water, and internet"),
                buildCategory(user, "Subscriptions",    TransactionType.EXPENSE, "#8b5cf6", "smartphone",  "Streaming, SaaS, and memberships"),
                buildCategory(user, "Shopping",         TransactionType.EXPENSE, "#f59e0b", "bag",         "Clothing, gear, and retail"),
                buildCategory(user, "Health & Fitness", TransactionType.EXPENSE, "#ec4899", "stethoscope", "Pharmacy, clinic, and gym"),
                buildCategory(user, "Salary",           TransactionType.INCOME,  "#10b981", "income-in",   "Primary payroll income"),
                buildCategory(user, "Freelance",        TransactionType.INCOME,  "#06b6d4", "briefcase",   "Consulting and side projects"),
                buildCategory(user, "Investments",      TransactionType.INCOME,  "#8b5cf6", "pie",         "Dividends, interest, and returns")
        );
        categoryRepository.saveAll(defaults);

        Account mainChecking = new Account();
        mainChecking.setUser(user);
        mainChecking.setName("Main Checking");
        mainChecking.setType(AccountType.BANK);
        mainChecking.setBalance(BigDecimal.ZERO);
        mainChecking.setCurrency(user.getCurrency());
        mainChecking.setColor("#3b82f6");
        mainChecking.setIcon("building");
        mainChecking.setDefault(true);

        Account cashWallet = new Account();
        cashWallet.setUser(user);
        cashWallet.setName("Cash Wallet");
        cashWallet.setType(AccountType.CASH);
        cashWallet.setBalance(BigDecimal.ZERO);
        cashWallet.setCurrency(user.getCurrency());
        cashWallet.setColor("#10b981");
        cashWallet.setIcon("wallet");
        cashWallet.setDefault(false);

        accountRepository.saveAll(List.of(mainChecking, cashWallet));
    }

    private Category buildCategory(User user, String name, TransactionType type, String color, String icon, String desc) {
        Category c = new Category();
        c.setUser(user);
        c.setName(name);
        c.setType(type);
        c.setColor(color);
        c.setIcon(icon);
        c.setDescription(desc);
        return c;
    }
}
