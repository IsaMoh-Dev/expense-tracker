import axios from 'axios';
import type {
  AccountRequest,
  AccountResponse,
  AnalyticsOverviewResponse,
  AuthResponse,
  BudgetRequest,
  BudgetResponse,
  CategoryRequest,
  CategoryResponse,
  PagedTransactionResponse,
  RecurringRequest,
  RecurringResponse,
  TransactionFilters,
  TransactionRequest,
  TransactionResponse,
  TransactionType,
  UserProfile,
} from '@/types';

const TOKEN_STORAGE_KEY = 'ledgerflow_token';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export const apiClient = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (path !== '/login' && path !== '/register') {
        setStoredToken(null);
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  register: (data: { fullName: string; email: string; password: string; currency?: string }) =>
    apiClient.post<AuthResponse>('/auth/register', data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/login', data).then((r) => r.data),
  demo: () => apiClient.post<AuthResponse>('/auth/demo').then((r) => r.data),
  me: () => apiClient.get<UserProfile>('/auth/me').then((r) => r.data),
  updateProfile: (data: {
    fullName: string;
    currency: string;
    monthlyIncomeGoal?: number;
    avatarColor?: string;
  }) => apiClient.put<UserProfile>('/auth/profile', data).then((r) => r.data),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    apiClient.put('/auth/password', data),
};

export const accountsApi = {
  list: () => apiClient.get<AccountResponse[]>('/accounts').then((r) => r.data),
  create: (data: AccountRequest) =>
    apiClient.post<AccountResponse>('/accounts', data).then((r) => r.data),
  update: (id: number, data: AccountRequest) =>
    apiClient.put<AccountResponse>(`/accounts/${id}`, data).then((r) => r.data),
  remove: (id: number) => apiClient.delete(`/accounts/${id}`),
};

export const categoriesApi = {
  list: (type?: TransactionType) =>
    apiClient
      .get<CategoryResponse[]>('/categories', { params: type ? { type } : undefined })
      .then((r) => r.data),
  create: (data: CategoryRequest) =>
    apiClient.post<CategoryResponse>('/categories', data).then((r) => r.data),
  update: (id: number, data: CategoryRequest) =>
    apiClient.put<CategoryResponse>(`/categories/${id}`, data).then((r) => r.data),
  remove: (id: number) => apiClient.delete(`/categories/${id}`),
};

export const transactionsApi = {
  list: (filters: TransactionFilters = {}) =>
    apiClient
      .get<PagedTransactionResponse>('/transactions', { params: filters })
      .then((r) => r.data),
  create: (data: TransactionRequest) =>
    apiClient.post<TransactionResponse>('/transactions', data).then((r) => r.data),
  update: (id: number, data: TransactionRequest) =>
    apiClient.put<TransactionResponse>(`/transactions/${id}`, data).then((r) => r.data),
  remove: (id: number) => apiClient.delete(`/transactions/${id}`),
  exportCsv: async (filters: TransactionFilters = {}) => {
    const res = await apiClient.get('/transactions/export/csv', {
      params: filters,
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ledgerflow-transactions-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export const budgetsApi = {
  list: (month: number, year: number) =>
    apiClient.get<BudgetResponse[]>('/budgets', { params: { month, year } }).then((r) => r.data),
  create: (data: BudgetRequest) =>
    apiClient.post<BudgetResponse>('/budgets', data).then((r) => r.data),
  update: (id: number, data: BudgetRequest) =>
    apiClient.put<BudgetResponse>(`/budgets/${id}`, data).then((r) => r.data),
  remove: (id: number) => apiClient.delete(`/budgets/${id}`),
};

export const recurringApi = {
  list: () => apiClient.get<RecurringResponse[]>('/recurring').then((r) => r.data),
  create: (data: RecurringRequest) =>
    apiClient.post<RecurringResponse>('/recurring', data).then((r) => r.data),
  update: (id: number, data: RecurringRequest) =>
    apiClient.put<RecurringResponse>(`/recurring/${id}`, data).then((r) => r.data),
  toggle: (id: number) =>
    apiClient.patch<RecurringResponse>(`/recurring/${id}/toggle`).then((r) => r.data),
  runNow: (id: number) =>
    apiClient.post<RecurringResponse>(`/recurring/${id}/run-now`).then((r) => r.data),
  remove: (id: number) => apiClient.delete(`/recurring/${id}`),
};

export const analyticsApi = {
  overview: (params: { startDate?: string; endDate?: string; year?: number }) =>
    apiClient.get<AnalyticsOverviewResponse>('/analytics/overview', { params }).then((r) => r.data),
};
