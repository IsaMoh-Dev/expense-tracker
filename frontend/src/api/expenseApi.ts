import axiosClient from './axiosClient'
import type {
  ExpenseRequest,
  ExpenseResponse,
  ExpenseSummary,
  ExpenseFilters,
} from '../types'

/**
 * EXPENSE API — all HTTP calls for /api/expenses endpoints.
 *
 * REST endpoints covered:
 *  getAll(filters?)     → GET  /api/expenses?categoryId=&startDate=&endDate=
 *  getById(id)          → GET  /api/expenses/:id
 *  search(keyword)      → GET  /api/expenses/search?keyword=
 *  getSummary(params?)  → GET  /api/expenses/summary?startDate=&endDate=&year=
 *  create(data)         → POST /api/expenses
 *  update(id, data)     → PUT  /api/expenses/:id
 *  remove(id)           → DELETE /api/expenses/:id
 */

const BASE = '/api/expenses'

export const expenseApi = {

  /**
   * Get expenses with optional filters.
   *
   * URLSearchParams builds the query string automatically:
   *   { categoryId: 1, startDate: '2024-01-01' }
   *   → '?categoryId=1&startDate=2024-01-01'
   *
   * We skip undefined/null values so we don't send '?categoryId=undefined'
   */
  getAll: async (filters?: ExpenseFilters): Promise<ExpenseResponse[]> => {
    const params = new URLSearchParams()

    if (filters?.categoryId)  params.append('categoryId', String(filters.categoryId))
    if (filters?.startDate)   params.append('startDate', filters.startDate)
    if (filters?.endDate)     params.append('endDate', filters.endDate)

    const url = params.toString() ? `${BASE}?${params}` : BASE
    const response = await axiosClient.get<ExpenseResponse[]>(url)
    return response.data
  },

  /** Get a single expense by ID */
  getById: async (id: number): Promise<ExpenseResponse> => {
    const response = await axiosClient.get<ExpenseResponse>(`${BASE}/${id}`)
    return response.data
  },

  /** Search expenses by description keyword */
  search: async (keyword: string): Promise<ExpenseResponse[]> => {
    const response = await axiosClient.get<ExpenseResponse[]>(
      `${BASE}/search?keyword=${encodeURIComponent(keyword)}`
    )
    return response.data
  },

  /**
   * Get the dashboard summary stats.
   * All params optional — backend defaults to current month / current year.
   */
  getSummary: async (params?: {
    startDate?: string
    endDate?: string
    year?: number
  }): Promise<ExpenseSummary> => {
    const query = new URLSearchParams()
    if (params?.startDate) query.append('startDate', params.startDate)
    if (params?.endDate)   query.append('endDate', params.endDate)
    if (params?.year)      query.append('year', String(params.year))

    const url = query.toString() ? `${BASE}/summary?${query}` : `${BASE}/summary`
    const response = await axiosClient.get<ExpenseSummary>(url)
    return response.data
  },

  /** Create a new expense */
  create: async (data: ExpenseRequest): Promise<ExpenseResponse> => {
    const response = await axiosClient.post<ExpenseResponse>(BASE, data)
    return response.data
  },

  /** Update an existing expense */
  update: async (id: number, data: ExpenseRequest): Promise<ExpenseResponse> => {
    const response = await axiosClient.put<ExpenseResponse>(`${BASE}/${id}`, data)
    return response.data
  },

  /** Delete an expense */
  remove: async (id: number): Promise<void> => {
    await axiosClient.delete(`${BASE}/${id}`)
  },
}
