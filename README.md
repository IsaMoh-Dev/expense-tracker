# Expense Tracker — Full Stack Learning Project

A complete expense tracking web app built to demonstrate the **workflow of a modern Java full-stack application**.
Built with React + TypeScript on the frontend and Spring Boot + PostgreSQL on the backend.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        BROWSER                                  │
│                                                                 │
│   React + TypeScript (Vite)          http://localhost:5173      │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐ │
│   │  Dashboard   │  │   Expenses   │  │     Categories       │ │
│   │   (charts)   │  │ (list/CRUD)  │  │    (list/CRUD)       │ │
│   └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘ │
│          │                 │                      │             │
│   ┌──────▼─────────────────▼──────────────────────▼───────────┐ │
│   │            Custom Hooks (useExpenses, useCategories)      │ │
│   │            API Layer  (axios → /api/*)                    │ │
│   └─────────────────────────────────────────────────────────-─┘ │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTP/JSON  (CORS: port 5173 allowed)
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                   SPRING BOOT BACKEND                           │
│                                                     port 8080   │
│                                                                 │
│   ┌──────────────────────────────────────────────────────────┐ │
│   │  Controllers  (@RestController)                          │ │
│   │  CategoryController    ExpenseController                 │ │
│   │  GET/POST/PUT/DELETE   GET/POST/PUT/DELETE + /summary    │ │
│   └──────────────────────────┬───────────────────────────────┘ │
│                              │ calls                            │
│   ┌──────────────────────────▼───────────────────────────────┐ │
│   │  Services  (@Service  @Transactional)                    │ │
│   │  CategoryService           ExpenseService                │ │
│   │  - business logic          - business logic              │ │
│   │  - duplicate check         - filter/search               │ │
│   │  - entity ↔ DTO mapping    - dashboard stats             │ │
│   └──────────────────────────┬───────────────────────────────┘ │
│                              │ calls                            │
│   ┌──────────────────────────▼───────────────────────────────┐ │
│   │  Repositories  (Spring Data JPA)                         │ │
│   │  CategoryRepository        ExpenseRepository             │ │
│   │  JpaRepository<Category>   JpaRepository<Expense>        │ │
│   │  + derived queries         + JPQL aggregation queries    │ │
│   └──────────────────────────┬───────────────────────────────┘ │
│                              │ SQL (via Hibernate ORM)          │
└──────────────────────────────┼──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                       POSTGRESQL                                │
│                                                     port 5432   │
│                                                                 │
│   ┌─────────────────────────┐   ┌────────────────────────────┐ │
│   │       categories        │   │         expenses           │ │
│   ├─────────────────────────┤   ├────────────────────────────┤ │
│   │ id          BIGSERIAL PK│   │ id           BIGSERIAL PK  │ │
│   │ name        VARCHAR(100)│   │ amount       DECIMAL(10,2) │ │
│   │ color       VARCHAR(7)  │   │ description  VARCHAR(255)  │ │
│   │ icon        VARCHAR(50) │◄──│ date         DATE          │ │
│   └─────────────────────────┘   │ notes        TEXT          │ │
│                                 │ category_id  BIGINT FK     │ │
│                                 │ created_at   TIMESTAMP     │ │
│                                 │ updated_at   TIMESTAMP     │ │
│                                 └────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Flow — What Happens on "Add Expense"

```
1. User fills out ExpenseForm and clicks "Add Expense"
   │
2. handleSubmit() validates client-side (amount > 0, date not future, etc.)
   │
3. expenseApi.create(payload) sends:
   POST http://localhost:8080/api/expenses
   Body: { "amount": 25.50, "description": "Lunch", "date": "2024-01-15", "categoryId": 1 }
   │
4. ExpenseController.createExpense(@Valid @RequestBody ExpenseRequest)
   → @Valid triggers Bean Validation — if fails → 400 Bad Request (GlobalExceptionHandler)
   │
5. ExpenseService.createExpense(request)
   → looks up Category by ID (throws 404 if not found)
   → builds Expense entity
   → expenseRepository.save(expense)
   │
6. Hibernate generates SQL:
   INSERT INTO expenses (amount, description, date, notes, category_id, created_at, updated_at)
   VALUES (25.50, 'Lunch', '2024-01-15', null, 1, NOW(), NOW())
   RETURNING id  → id = 42
   │
7. Service maps Expense entity → ExpenseResponse DTO
8. Controller returns: HTTP 201 Created + JSON body
9. Axios receives response → resolves promise
10. useExpenses hook adds new expense to local state (optimistic update)
11. React re-renders table — new row appears instantly
12. react-hot-toast shows "Expense added!" notification
```

---

## Project Structure

```
Expense_Tracker/
├── backend/                          ← Spring Boot (Maven)
│   └── src/main/java/com/expensetracker/
│       ├── ExpenseTrackerApplication.java   ← @SpringBootApplication entry point
│       ├── config/
│       │   └── CorsConfig.java              ← Allow requests from port 5173
│       ├── model/                           ← JPA Entities (map to DB tables)
│       │   ├── Category.java                ← @Entity, @OneToMany
│       │   └── Expense.java                 ← @Entity, @ManyToOne, @PrePersist
│       ├── repository/                      ← Data access (no SQL needed)
│       │   ├── CategoryRepository.java      ← extends JpaRepository
│       │   └── ExpenseRepository.java       ← + JPQL aggregation queries
│       ├── service/                         ← Business logic
│       │   ├── CategoryService.java         ← CRUD + duplicate check
│       │   └── ExpenseService.java          ← CRUD + filter + stats
│       ├── controller/                      ← REST endpoints
│       │   ├── CategoryController.java      ← /api/categories
│       │   └── ExpenseController.java       ← /api/expenses + /summary
│       ├── dto/                             ← Request/Response shapes
│       │   ├── CategoryRequest/Response.java
│       │   ├── ExpenseRequest/Response.java
│       │   └── ExpenseSummary.java          ← Dashboard stats DTO
│       └── exception/                       ← Error handling
│           ├── ResourceNotFoundException.java     ← 404
│           ├── DuplicateResourceException.java    ← 409
│           └── GlobalExceptionHandler.java        ← @RestControllerAdvice
│
└── frontend/                         ← React + TypeScript (Vite)
    └── src/
        ├── main.tsx                  ← ReactDOM.createRoot entry point
        ├── App.tsx                   ← BrowserRouter + Routes + Layout
        ├── index.css                 ← Tailwind directives + custom classes
        ├── types/
        │   └── index.ts              ← TypeScript interfaces (mirror Java DTOs)
        ├── api/
        │   ├── axiosClient.ts        ← Axios instance + interceptors
        │   ├── categoryApi.ts        ← Category HTTP calls
        │   └── expenseApi.ts         ← Expense HTTP calls
        ├── hooks/
        │   ├── useCategories.ts      ← Category state + CRUD actions
        │   ├── useExpenses.ts        ← Expense state + filter + CRUD
        │   └── useSummary.ts         ← Dashboard stats + date range
        ├── components/
        │   ├── ExpenseForm.tsx       ← Create/Edit form (controlled inputs)
        │   └── ui/
        │       ├── StatCard.tsx      ← Dashboard metric tile
        │       ├── Modal.tsx         ← Accessible dialog (Escape, backdrop)
        │       ├── Spinner.tsx       ← Loading indicator
        │       ├── EmptyState.tsx    ← Empty list placeholder
        │       └── ConfirmDialog.tsx ← Delete confirmation
        └── pages/
            ├── DashboardPage.tsx     ← Stats + bar chart + pie chart
            ├── ExpensesPage.tsx      ← List + search + filter + CRUD
            └── CategoriesPage.tsx    ← Grid + CRUD + color picker
```

---

## Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Java JDK | 17+ | Run Spring Boot |
| Maven | 3.8+ | Build Java project |
| Node.js | 18+ | Run React frontend |
| PostgreSQL | 14+ | Database |

---

## Setup & Run

### 1. Create the PostgreSQL database

```sql
-- Run in psql or pgAdmin
CREATE DATABASE expense_tracker_db;
```

### 2. Configure the backend

Edit `backend/src/main/resources/application.properties`:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/expense_tracker_db
spring.datasource.username=postgres
spring.datasource.password=YOUR_PASSWORD_HERE
```

### 3. Start the Spring Boot backend

```bash
cd backend
./mvnw spring-boot:run
# Windows:
mvnw.cmd spring-boot:run
```

Hibernate will automatically create the `categories` and `expenses` tables on first run
(`spring.jpa.hibernate.ddl-auto=update`).

Backend ready at: **http://localhost:8080**

### 4. Start the React frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend ready at: **http://localhost:5173**

---

## REST API Reference

### Categories — `/api/categories`

| Method | URL | Description | Body |
|--------|-----|-------------|------|
| GET | `/api/categories` | Get all categories | — |
| GET | `/api/categories/{id}` | Get one category | — |
| POST | `/api/categories` | Create category | `CategoryRequest` |
| PUT | `/api/categories/{id}` | Update category | `CategoryRequest` |
| DELETE | `/api/categories/{id}` | Delete category (+ its expenses) | — |

### Expenses — `/api/expenses`

| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/expenses` | All expenses (optional: `?categoryId=&startDate=&endDate=`) |
| GET | `/api/expenses/{id}` | Get one expense |
| GET | `/api/expenses/search?keyword=` | Search by description |
| GET | `/api/expenses/summary` | Dashboard stats (optional: `?startDate=&endDate=&year=`) |
| POST | `/api/expenses` | Create expense |
| PUT | `/api/expenses/{id}` | Update expense |
| DELETE | `/api/expenses/{id}` | Delete expense |

### Example Requests (curl)

```bash
# Create a category
curl -X POST http://localhost:8080/api/categories \
  -H "Content-Type: application/json" \
  -d '{"name":"Food","color":"#ef4444","icon":"🍔"}'

# Create an expense
curl -X POST http://localhost:8080/api/expenses \
  -H "Content-Type: application/json" \
  -d '{"amount":25.50,"description":"Lunch","date":"2024-01-15","categoryId":1}'

# Get this month summary
curl http://localhost:8080/api/expenses/summary
```

---

## Key Java Concepts Demonstrated

| Concept | Where to find it |
|---------|-----------------|
| `@Entity` + JPA annotations | `model/Category.java`, `model/Expense.java` |
| `@OneToMany` / `@ManyToOne` relationship | Both model classes |
| `@PrePersist` / `@PreUpdate` lifecycle | `model/Expense.java` |
| Derived query methods | `repository/CategoryRepository.java` |
| JPQL `@Query` with aggregation | `repository/ExpenseRepository.java` |
| `@Service` + `@Transactional` | `service/CategoryService.java` |
| Constructor injection (`@RequiredArgsConstructor`) | All service classes |
| DTOs + `@Valid` Bean Validation | `dto/` + controllers |
| `@RestControllerAdvice` global error handler | `exception/GlobalExceptionHandler.java` |
| `@PathVariable` + `@RequestParam` | `controller/ExpenseController.java` |
| `ResponseEntity` HTTP status control | All controllers |

## Key React / TypeScript Concepts Demonstrated

| Concept | Where to find it |
|---------|-----------------|
| TypeScript interfaces mirroring Java DTOs | `types/index.ts` |
| Axios instance + interceptors | `api/axiosClient.ts` |
| Custom hooks (`useCallback`, `useEffect`, `useState`) | `hooks/` |
| Controlled form inputs + client validation | `components/ExpenseForm.tsx` |
| Optimistic UI updates | All mutation functions in hooks |
| React Router v6 `<Routes>`, `<NavLink>`, `end` prop | `App.tsx` |
| Responsive layout (sidebar + mobile overlay) | `App.tsx` |
| Recharts `ResponsiveContainer`, `BarChart`, `PieChart` | `pages/DashboardPage.tsx` |

---

## Seed Data (optional)

Run this SQL to start with some sample data:

```sql
-- Categories
INSERT INTO categories (name, color, icon) VALUES
  ('Food & Dining',   '#ef4444', '🍔'),
  ('Transport',       '#3b82f6', '🚗'),
  ('Entertainment',   '#8b5cf6', '🎬'),
  ('Shopping',        '#f59e0b', '🛍️'),
  ('Health',          '#10b981', '💊'),
  ('Utilities',       '#64748b', '💡');

-- Sample expenses (adjust category IDs if needed)
INSERT INTO expenses (amount, description, date, category_id, created_at, updated_at) VALUES
  (12.50,  'Lunch',                    CURRENT_DATE - 1,  1, NOW(), NOW()),
  (45.00,  'Weekly groceries',         CURRENT_DATE - 3,  1, NOW(), NOW()),
  (25.00,  'Uber ride',                CURRENT_DATE - 2,  2, NOW(), NOW()),
  (15.00,  'Movie ticket',             CURRENT_DATE - 5,  3, NOW(), NOW()),
  (89.99,  'New headphones',           CURRENT_DATE - 7,  4, NOW(), NOW()),
  (120.00, 'Electricity bill',         CURRENT_DATE - 10, 6, NOW(), NOW());
```
