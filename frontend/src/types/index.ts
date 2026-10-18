/**
 * TYPESCRIPT TYPES
 *
 * These mirror the Java DTOs exactly.
 * TypeScript checks these at compile time — if the API sends
 * a different shape, TypeScript will warn you immediately.
 *
 * Think of it as a contract between frontend and backend.
 */

// =============================================================
// CATEGORY
// =============================================================

/** What we SEND to the API (POST/PUT) — mirrors CategoryRequest.java */
export interface CategoryRequest {
  name: string;
  color?: string;   // optional — ? means the field may be undefined
  icon?: string;
}

/** What we RECEIVE from the API — mirrors CategoryResponse.java */
export interface CategoryResponse {
  id: number;
  name: string;
  color: string | null;
  icon: string | null;
  expenseCount: number;
}

// =============================================================
// EXPENSE
// =============================================================

/** What we SEND to the API — mirrors ExpenseRequest.java */
export interface ExpenseRequest {
  amount: number;
  description: string;
  date: string;          // ISO date string "YYYY-MM-DD" (LocalDate serializes to this)
  notes?: string;
  categoryId: number;
}

/** What we RECEIVE from the API — mirrors ExpenseResponse.java */
export interface ExpenseResponse {
  id: number;
  amount: number;
  description: string;
  date: string;          // "YYYY-MM-DD"
  notes: string | null;
  categoryId: number;
  categoryName: string;
  categoryColor: string | null;
  categoryIcon: string | null;
  createdAt: string;     // ISO datetime string
  updatedAt: string;
}

// =============================================================
// SUMMARY / DASHBOARD  — mirrors ExpenseSummary.java
// =============================================================

export interface CategoryBreakdown {
  categoryId: number;
  categoryName: string;
  categoryColor: string | null;
  total: number;
  percentage: number;
}

export interface MonthlyTotal {
  month: number;       // 1-12
  monthName: string;   // "January", "February", ...
  total: number;
}

export interface ExpenseSummary {
  totalAmount: number;
  expenseCount: number;
  averageAmount: number;
  categoryBreakdowns: CategoryBreakdown[];
  monthlyTotals: MonthlyTotal[];
}

// =============================================================
// UTILITY TYPES — used in components and hooks
// =============================================================

/** Generic API error shape returned by GlobalExceptionHandler.java */
export interface ApiError {
  status: number;
  message: string;
  timestamp: string;
  errors?: Record<string, string>; // validation errors: { fieldName: "message" }
}

/** Filter state for the expenses list page */
export interface ExpenseFilters {
  categoryId?: number;
  startDate?: string;
  endDate?: string;
  keyword?: string;
}
