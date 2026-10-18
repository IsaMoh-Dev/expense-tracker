import { useState, useEffect, useCallback } from 'react'
import { expenseApi } from '../api/expenseApi'
import type { ExpenseSummary, ApiError } from '../types'
import { format } from 'date-fns'

/**
 * CUSTOM HOOK — useSummary
 *
 * Fetches the dashboard summary stats.
 * Defaults to the current month's date range and current year.
 *
 * date-fns is a modern date utility library (like moment.js but smaller).
 * format(date, 'yyyy-MM-dd') → "2024-01-15" (matches LocalDate in Java)
 */
export function useSummary() {
  const [summary, setSummary] = useState<ExpenseSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Date range state — defaults to current month
  const [startDate, setStartDate] = useState<string>(
    // First day of current month: 2024-01-01
    format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd')
  )
  const [endDate, setEndDate] = useState<string>(
    // Today: 2024-01-15
    format(new Date(), 'yyyy-MM-dd')
  )
  const [year, setYear] = useState<number>(new Date().getFullYear())

  const fetchSummary = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await expenseApi.getSummary({ startDate, endDate, year })
      setSummary(data)
    } catch (err) {
      const apiError = err as ApiError
      setError(apiError.message)
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate, year])

  useEffect(() => {
    fetchSummary()
  }, [fetchSummary])

  return {
    summary,
    loading,
    error,
    startDate,
    endDate,
    year,
    setStartDate,
    setEndDate,
    setYear,
    refetch: fetchSummary,
  }
}
