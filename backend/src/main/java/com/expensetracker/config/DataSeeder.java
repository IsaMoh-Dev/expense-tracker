package com.expensetracker.config;

import com.expensetracker.model.*;
import com.expensetracker.repository.*;
import com.expensetracker.service.AuthService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Component
@Profile("!test")
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final CategoryRepository categoryRepository;
    private final TransactionRepository transactionRepository;
    private final BudgetRepository budgetRepository;
    private final RecurringTransactionRepository recurringRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            UserRepository userRepository,
            AccountRepository accountRepository,
            CategoryRepository categoryRepository,
            TransactionRepository transactionRepository,
            BudgetRepository budgetRepository,
            RecurringTransactionRepository recurringRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.categoryRepository = categoryRepository;
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
        this.recurringRepository = recurringRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.existsByEmailIgnoreCase(AuthService.DEMO_EMAIL)) {
            return;
        }

        log.info("Seeding realistic demo workspace for {}", AuthService.DEMO_EMAIL);

        User demo = new User();
        demo.setFullName("Alex Rivera");
        demo.setEmail(AuthService.DEMO_EMAIL);
        demo.setPasswordHash(passwordEncoder.encode("Demo1234!"));
        demo.setCurrency("USD");
        demo.setMonthlyIncomeGoal(new BigDecimal("6800.00"));
        demo.setAvatarColor("#6366f1");
        demo = userRepository.save(demo);

        // Accounts
        Account checking = createAccount(demo, "Chase Total Checking", AccountType.BANK, new BigDecimal("8420.50"), "#3b82f6", "building", true);
        Account creditCard = createAccount(demo, "Sapphire Reserve", AccountType.CREDIT_CARD, new BigDecimal("-945.20"), "#8b5cf6", "creditcard", false);
        Account savings = createAccount(demo, "High-Yield Vault", AccountType.SAVINGS, new BigDecimal("19500.00"), "#10b981", "pie", false);
        Account cash = createAccount(demo, "Cash Wallet", AccountType.CASH, new BigDecimal("315.00"), "#f59e0b", "wallet", false);

        // Categories
        Category food = createCategory(demo, "Food & Dining", TransactionType.EXPENSE, "#ef4444", "utensils", "Restaurants, coffee & delivery");
        Category groceries = createCategory(demo, "Groceries", TransactionType.EXPENSE, "#10b981", "shopping", "Weekly supermarket runs");
        Category housing = createCategory(demo, "Housing & Rent", TransactionType.EXPENSE, "#6366f1", "home", "Apartment rent & HOA");
        Category transport = createCategory(demo, "Transport", TransactionType.EXPENSE, "#3b82f6", "car", "Fuel, Uber & transit");
        Category utilities = createCategory(demo, "Utilities & Bills", TransactionType.EXPENSE, "#64748b", "zap", "Electricity, fiber & mobile");
        Category subscriptions = createCategory(demo, "Subscriptions", TransactionType.EXPENSE, "#a855f7", "smartphone", "Cloud, music & streaming");
        Category shopping = createCategory(demo, "Shopping", TransactionType.EXPENSE, "#f59e0b", "bag", "Tech, apparel & home goods");
        Category health = createCategory(demo, "Health & Fitness", TransactionType.EXPENSE, "#ec4899", "stethoscope", "Gym membership & pharmacy");

        Category salary = createCategory(demo, "Primary Salary", TransactionType.INCOME, "#10b981", "income-in", "Monthly payroll deposit");
        Category freelance = createCategory(demo, "Consulting", TransactionType.INCOME, "#06b6d4", "briefcase", "Side engineering contracts");
        Category dividends = createCategory(demo, "Investments", TransactionType.INCOME, "#8b5cf6", "pie", "Index fund dividends & interest");

        LocalDate today = LocalDate.now();
        LocalDate monthStart = today.withDayOfMonth(1);

        // Seed 4 months of realistic history (including current month)
        for (int monthsAgo = 3; monthsAgo >= 0; monthsAgo--) {
            LocalDate base = monthStart.minusMonths(monthsAgo);
            int maxDay = (monthsAgo == 0) ? Math.max(1, today.getDayOfMonth()) : base.lengthOfMonth();

            addTx(demo, salary, checking, TransactionType.INCOME, "5400.00", "Monthly Payroll Deposit", "Acme Tech Corp", base.withDayOfMonth(1), "Direct Deposit", "payroll", null);
            addTx(demo, housing, checking, TransactionType.EXPENSE, "1850.00", "Apartment Monthly Rent", "Skyline Living", base.withDayOfMonth(Math.min(2, maxDay)), "ACH Transfer", "housing,fixed", null);
            addTx(demo, utilities, checking, TransactionType.EXPENSE, "134.50", "Electric & Fiber Internet", "ConEd / Sonic", base.withDayOfMonth(Math.min(4, maxDay)), "Auto-Pay", "utilities", null);

            if (maxDay >= 5) {
                addTx(demo, groceries, creditCard, TransactionType.EXPENSE, "148.20", "Weekly Organic Groceries", "Trader Joe's", base.withDayOfMonth(5), "Credit Card", "food", null);
                addTx(demo, subscriptions, creditCard, TransactionType.EXPENSE, "22.99", "Netflix & Spotify Duo", "Netflix", base.withDayOfMonth(5), "Credit Card", "recurring", null);
            }
            if (maxDay >= 8) {
                addTx(demo, transport, creditCard, TransactionType.EXPENSE, "54.40", "City Transit & Airport Uber", "Uber", base.withDayOfMonth(8), "Apple Pay", "commute", null);
                addTx(demo, food, creditCard, TransactionType.EXPENSE, "68.50", "Dinner with Product Team", "Osteria Mozza", base.withDayOfMonth(8), "Credit Card", "dining", null);
            }
            if (maxDay >= 11) {
                addTx(demo, freelance, checking, TransactionType.INCOME, monthsAgo % 2 == 0 ? "1250.00" : "850.00", "UI Architecture Advisory", "Northstar Labs", base.withDayOfMonth(11), "Wire Transfer", "freelance", null);
                addTx(demo, health, checking, TransactionType.EXPENSE, "75.00", "Equinox / Fitness Club", "Equinox", base.withDayOfMonth(11), "Debit Card", "wellness", null);
            }
            if (maxDay >= 14) {
                addTx(demo, groceries, creditCard, TransactionType.EXPENSE, "162.80", "Fresh Produce & Pantry", "Whole Foods", base.withDayOfMonth(14), "Credit Card", "groceries", null);
                addTx(demo, food, cash, TransactionType.EXPENSE, "18.75", "Artisan Pour-Over & Pastry", "Blue Bottle", base.withDayOfMonth(14), "Cash", "coffee", null);
            }
            if (maxDay >= 18) {
                addTx(demo, shopping, creditCard, TransactionType.EXPENSE, monthsAgo == 1 ? "319.00" : "129.99", "Mechanical Keyboard & Desk Mat", "Keychron", base.withDayOfMonth(18), "Credit Card", "workspace", null);
                addTx(demo, dividends, savings, TransactionType.INCOME, "92.40", "High-Yield Monthly Interest", "Ally Vault", base.withDayOfMonth(18), "Interest", "passive", null);
            }
            if (maxDay >= 22) {
                addTx(demo, food, creditCard, TransactionType.EXPENSE, "94.30", "Weekend Sushi Night", "Nobu Express", base.withDayOfMonth(22), "Credit Card", "dining", null);
                addTx(demo, transport, checking, TransactionType.EXPENSE, "48.00", "EV Supercharging", "Tesla Supercharger", base.withDayOfMonth(22), "Auto-Pay", "auto", null);
            }
            if (maxDay >= 26) {
                addTx(demo, groceries, creditCard, TransactionType.EXPENSE, "139.10", "Monthly Bulk Essentials", "Costco", base.withDayOfMonth(26), "Credit Card", "groceries", null);
            }
        }

        // Extra recent transactions in the last few days so Today/This Month looks rich regardless of day of month
        addTx(demo, food, creditCard, TransactionType.EXPENSE, "42.60", "Lunch Bowl & Matcha", "Sweetgreen", today.minusDays(1), "Apple Pay", "lunch", "Team lunch");
        addTx(demo, groceries, creditCard, TransactionType.EXPENSE, "118.40", "Weekly Grocery Haul", "Whole Foods", today.minusDays(2), "Credit Card", "groceries", null);
        addTx(demo, transport, cash, TransactionType.EXPENSE, "24.00", "Downtown Parking Garage", "SpotHero", today.minusDays(3), "Cash", "parking", null);
        addTx(demo, subscriptions, creditCard, TransactionType.EXPENSE, "19.99", "Cloud Storage & AI Pro", "Google One", today.minusDays(4), "Credit Card", "saas", null);

        // Current month budgets (mix of healthy, warning, and exceeded to showcase alerts)
        int curMonth = today.getMonthValue();
        int curYear = today.getYear();
        createBudget(demo, housing, new BigDecimal("1900.00"), curMonth, curYear, 90);
        createBudget(demo, groceries, new BigDecimal("500.00"), curMonth, curYear, 80);
        createBudget(demo, food, new BigDecimal("220.00"), curMonth, curYear, 80);
        createBudget(demo, transport, new BigDecimal("160.00"), curMonth, curYear, 80);
        createBudget(demo, shopping, new BigDecimal("250.00"), curMonth, curYear, 80);
        createBudget(demo, subscriptions, new BigDecimal("60.00"), curMonth, curYear, 75);

        // Recurring transactions
        createRecurring(demo, housing, checking, TransactionType.EXPENSE, new BigDecimal("1850.00"), "Monthly Apartment Rent", "Skyline Living", RecurrenceFrequency.MONTHLY, monthStart.plusMonths(1).withDayOfMonth(1), true);
        createRecurring(demo, salary, checking, TransactionType.INCOME, new BigDecimal("5400.00"), "Primary Payroll Salary", "Acme Tech Corp", RecurrenceFrequency.MONTHLY, monthStart.plusMonths(1).withDayOfMonth(1), true);
        createRecurring(demo, subscriptions, creditCard, TransactionType.EXPENSE, new BigDecimal("22.99"), "Netflix & Spotify Bundle", "Netflix", RecurrenceFrequency.MONTHLY, today.plusDays(6), true);
        createRecurring(demo, utilities, checking, TransactionType.EXPENSE, new BigDecimal("79.00"), "Gigabit Fiber Internet", "Sonic Fiber", RecurrenceFrequency.MONTHLY, today.plusDays(11), true);
        createRecurring(demo, health, checking, TransactionType.EXPENSE, new BigDecimal("75.00"), "Fitness Club Membership", "Equinox", RecurrenceFrequency.MONTHLY, today.plusDays(15), true);
    }

    private Account createAccount(User u, String name, AccountType type, BigDecimal balance, String color, String icon, boolean isDefault) {
        Account a = new Account();
        a.setUser(u);
        a.setName(name);
        a.setType(type);
        a.setBalance(balance);
        a.setCurrency(u.getCurrency());
        a.setColor(color);
        a.setIcon(icon);
        a.setDefault(isDefault);
        return accountRepository.save(a);
    }

    private Category createCategory(User u, String name, TransactionType type, String color, String icon, String desc) {
        Category c = new Category();
        c.setUser(u);
        c.setName(name);
        c.setType(type);
        c.setColor(color);
        c.setIcon(icon);
        c.setDescription(desc);
        return categoryRepository.save(c);
    }

    private void addTx(User u, Category c, Account a, TransactionType type, String amt, String desc, String merchant, LocalDate date, String method, String tags, String notes) {
        Transaction t = new Transaction();
        t.setUser(u);
        t.setCategory(c);
        t.setAccount(a);
        t.setType(type);
        t.setAmount(new BigDecimal(amt));
        t.setDescription(desc);
        t.setMerchant(merchant);
        t.setDate(date);
        t.setPaymentMethod(method);
        t.setTags(tags);
        t.setNotes(notes);
        transactionRepository.save(t);
    }

    private void createBudget(User u, Category c, BigDecimal limit, int month, int year, int threshold) {
        Budget b = new Budget();
        b.setUser(u);
        b.setCategory(c);
        b.setAmountLimit(limit);
        b.setMonth(month);
        b.setYear(year);
        b.setAlertThresholdPct(threshold);
        budgetRepository.save(b);
    }

    private void createRecurring(User u, Category c, Account a, TransactionType type, BigDecimal amt, String desc, String merchant, RecurrenceFrequency freq, LocalDate nextRun, boolean active) {
        RecurringTransaction r = new RecurringTransaction();
        r.setUser(u);
        r.setCategory(c);
        r.setAccount(a);
        r.setType(type);
        r.setAmount(amt);
        r.setDescription(desc);
        r.setMerchant(merchant);
        r.setFrequency(freq);
        r.setNextRunDate(nextRun);
        r.setActive(active);
        recurringRepository.save(r);
    }
}
