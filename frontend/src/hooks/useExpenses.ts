import { useState, useEffect, useCallback } from 'react'
import { expenseApi } from '../api/expenseApi'
import type { ExpenseResponse, ExpenseRequest, ExpenseFilters, ApiError } from '../types'
import toast from 'react-hot-toast'

/**
 * CUSTOM HOOK — useExpenses
 *
 * More complex than useCategories because:
 *   - Supports filters (categoryId, date range, keyword search)
 *   - Re-fetches when filters change (filters is a dependency)
 *   - Separate search mode vs filtered list mode
 *
 * IMPORTANT PATTERN — filters as a dependency:
 *   useEffect(..., [fetchExpenses]) runs again when fetchExpenses changes.
 *   fetchExpenses is a useCallback with [filters] as its dep.
 *   So: filter change → new fetchExpenses → useEffect re-runs → new API call.
 *   This is the correct React way to re-fetch on parameter changes.
 */
export function useExpenses(initialFilters?: ExpenseFilters) {
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<ExpenseFilters>(initialFilters ?? {})

  // ---------- FETCH (respects current filters) ----------
  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      let data: ExpenseResponse[]

      // If there's a keyword, use the search endpoint
      if (filters.keyword && filters.keyword.trim()) {
        data = await expenseApi.search(filters.keyword.trim())
      } else {
        // Otherwise use the filtered list endpoint
        data = await expenseApi.getAll(filters)
      }

      setExpenses(data)
    } catch (err) {
      const apiError = err as ApiError
      setError(apiError.message)
    } finally {
      setLoading(false)
    }
  }, [filters]) // re-create when filters change → triggers useEffect below

  useEffect(() => {
    fetchExpenses()
  }, [fetchExpenses])

  // ---------- UPDATE FILTERS ----------
  /**
   * Components call updateFilters({ categoryId: 2 }) to change one filter.
   * We spread existing filters and override only what changed.
   *
   * Functional update form: setFilters(prev => ...) is safer than
   * setFilters({ ...filters, ...newFilters }) because it always works
   * off the latest state, even inside closures.
   */
  const updateFilters = useCallback((newFilters: Partial<ExpenseFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
  }, [])

  const clearFilters = useCallback(() => {
    setFilters({})
  }, [])

  // ---------- CREATE ----------
  const createExpense = useCallback(async (data: ExpenseRequest): Promise<boolean> => {
    try {
      const created = await expenseApi.create(data)
      // Add new expense to the top of the list (newest first)
      setExpenses(prev => [created, ...prev])
      toast.success('Expense added!')
      return true
    } catch (err) {
      const apiError = err as ApiError
      // Show field-level validation errors if present
      if (apiError.errors) {
        const firstError = Object.values(apiError.errors)[0]
        toast.error(firstError)
      } else {
        toast.error(apiError.message)
      }
      return false
    }
  }, [])

  // ---------- UPDATE ----------
  const updateExpense = useCallback(async (id: number, data: ExpenseRequest): Promise<boolean> => {
    try {
      const updated = await expenseApi.update(id, data)
      setExpenses(prev => prev.map(e => e.id === id ? updated : e))
      toast.success('Expense updated!')
      return true
    } catch (err) {
      const apiError = err as ApiError
      toast.error(apiError.message)
      return false
    }
  }, [])

  // ---------- DELETE ----------
  const deleteExpense = useCallback(async (id: number): Promise<boolean> => {
    try {
      await expenseApi.remove(id)
      setExpenses(prev => prev.filter(e => e.id !== id))
      toast.success('Expense deleted')
      return true
    } catch (err) {
      const apiError = err as ApiError
      toast.error(apiError.message)
      return false
    }
  }, [])

  return {
    expenses,
    loading,
    error,
    filters,
    updateFilters,
    clearFilters,
    refetch: fetchExpenses,
    createExpense,
    updateExpense,
    deleteExpense,
  }
}
