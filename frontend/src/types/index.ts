export type TransactionType = 'EXPENSE' | 'INCOME';
export type AccountType = 'BANK' | 'CASH' | 'CREDIT_CARD' | 'SAVINGS' | 'E_WALLET';
export type RecurrenceFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
export type BudgetStatus = 'ON_TRACK' | 'WARNING' | 'EXCEEDED';

export interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  currency: string;
  monthlyIncomeGoal: number;
  avatarColor: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresInMs: number;
  user: UserProfile;
}

export interface AccountRequest {
  name: string;
  type: AccountType;
  balance: number;
  color?: string;
  icon?: string;
  isDefault?: boolean;
}

export interface AccountResponse {
  id: number;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  color: string;
  icon: string;
  isDefault: boolean;
  transactionCount: number;
  updatedAt: string;
}

export interface CategoryRequest {
  name: string;
  type: TransactionType;
  color?: string;
  icon?: string;
  description?: string;
}

export interface CategoryResponse {
  id: number;
  name: string;
  type: TransactionType;
  color: string | null;
  icon: string | null;
  description: string | null;
  expenseCount: number;
}

export interface TransactionRequest {
  type: TransactionType;
  amount: number;
  description: string;
  merchant?: string;
  date: string;
  paymentMethod?: string;
  tags?: string;
  notes?: string;
  categoryId: number;
  accountId?: number | null;
}

export interface TransactionResponse {
  id: number;
  type: TransactionType;
  amount: number;
  description: string;
  merchant: string | null;
  date: string;
  paymentMethod: string | null;
  tags: string | null;
  notes: string | null;
  categoryId: number;
  categoryName: string;
  categoryColor: string | null;
  categoryIcon: string | null;
  accountId: number | null;
  accountName: string | null;
  accountIcon: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PagedTransactionResponse {
  items: TransactionResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  totalIncome: number;
  totalExpense: number;
}

export interface TransactionFilters {
  type?: TransactionType;
  categoryId?: number;
  accountId?: number;
  startDate?: string;
  endDate?: string;
  keyword?: string;
  sortBy?: 'date' | 'amount' | 'description';
  sortDir?: 'asc' | 'desc';
  page?: number;
  size?: number;
}

export interface BudgetRequest {
  categoryId: number;
  amountLimit: number;
  month: number;
  year: number;
  alertThresholdPct?: number;
}

export interface BudgetResponse {
  id: number;
  categoryId: number;
  categoryName: string;
  categoryColor: string | null;
  categoryIcon: string | null;
  amountLimit: number;
  spentAmount: number;
  remainingAmount: number;
  percentageUsed: number;
  month: number;
  year: number;
  alertThresholdPct: number;
  status: BudgetStatus;
}

export interface RecurringRequest {
  type: TransactionType;
  amount: number;
  description: string;
  merchant?: string;
  frequency: RecurrenceFrequency;
  nextRunDate: string;
  categoryId: number;
  accountId?: number | null;
  active?: boolean;
  notes?: string;
}

export interface RecurringResponse {
  id: number;
  type: TransactionType;
  amount: number;
  description: string;
  merchant: string | null;
  frequency: RecurrenceFrequency;
  nextRunDate: string;
  lastRunDate: string | null;
  active: boolean;
  notes: string | null;
  categoryId: number;
  categoryName: string;
  categoryColor: string | null;
  categoryIcon: string | null;
  accountId: number | null;
  accountName: string | null;
}

export interface CategoryBreakdownDto {
  categoryId: number;
  categoryName: string;
  categoryColor: string | null;
  categoryIcon: string | null;
  total: number;
  transactionCount: number;
  percentage: number;
}

export interface MonthlyCashflowDto {
  month: number;
  monthName: string;
  income: number;
  expense: number;
  net: number;
}

export interface DailyPointDto {
  date: string;
  expense: number;
  income: number;
}

export interface AnalyticsOverviewResponse {
  totalBalance: number;
  periodIncome: number;
  periodExpense: number;
  netSavings: number;
  savingsRatePct: number;
  incomeChangePct: number | null;
  expenseChangePct: number | null;
  transactionCount: number;
  averageExpense: number;
  categoryBreakdowns: CategoryBreakdownDto[];
  monthlyCashflow: MonthlyCashflowDto[];
  dailyTrend: DailyPointDto[];
  budgetHealth: BudgetResponse[];
  recentTransactions: TransactionResponse[];
  upcomingRecurring: RecurringResponse[];
}
