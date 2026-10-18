import { useState, useEffect, useCallback } from 'react'
import { categoryApi } from '../api/categoryApi'
import type { CategoryResponse, CategoryRequest, ApiError } from '../types'
import toast from 'react-hot-toast'

/**
 * CUSTOM HOOK — useCategories
 *
 * WHY CUSTOM HOOKS?
 * If we wrote data-fetching logic directly in each component:
 *   - CategoriesPage needs fetch + loading + error state
 *   - ExpenseForm dropdown also needs categories
 *   - Both pages would have DUPLICATE code
 *
 * A custom hook extracts that logic ONCE.
 * Any component that needs categories just calls useCategories()
 * and gets back { categories, loading, error, createCategory, ... }
 *
 * HOOK RULES (must follow these or React breaks):
 *   1. Only call hooks at the top level — never inside loops/conditions
 *   2. Only call hooks from React functions (components or other hooks)
 *   3. Hook names must start with "use"
 *
 * STATE MANAGEMENT PATTERN used here:
 *   - useState for local state (categories list, loading flag, error)
 *   - useEffect to fetch data when the component mounts
 *   - useCallback to memoize functions (prevents infinite re-render loops)
 */
export function useCategories() {
  // ---------- STATE ----------
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [loading, setLoading] = useState(true)      // true = initial fetch in progress
  const [error, setError] = useState<string | null>(null)

  // ---------- FETCH ALL ----------
  /**
   * useCallback(fn, [deps]) — memoizes the function.
   * Without it: every render creates a NEW function reference →
   * useEffect sees a "new" dependency → fetches again → infinite loop.
   * Empty deps [] means: create this function once, never recreate it.
   */
  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await categoryApi.getAll()
      setCategories(data)
    } catch (err) {
      const apiError = err as ApiError
      setError(apiError.message)
    } finally {
      // finally always runs — ensures loading turns off even on error
      setLoading(false)
    }
  }, [])

  /**
   * useEffect(fn, [deps]) — runs AFTER the component renders.
   * deps = [fetchCategories] means: run when component mounts,
   * and again only if fetchCategories changes (it won't, because useCallback).
   *
   * This is equivalent to componentDidMount in class components.
   */
  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  // ---------- CREATE ----------
  const createCategory = useCallback(async (data: CategoryRequest): Promise<boolean> => {
    try {
      const newCategory = await categoryApi.create(data)
      // Optimistically add to local state — no need to re-fetch the whole list
      setCategories(prev => [...prev, newCategory])
      toast.success(`Category "${newCategory.name}" created!`)
      return true  // signal success to the calling component
    } catch (err) {
      const apiError = err as ApiError
      toast.error(apiError.message)
      return false
    }
  }, [])

  // ---------- UPDATE ----------
  const updateCategory = useCallback(async (id: number, data: CategoryRequest): Promise<boolean> => {
    try {
      const updated = await categoryApi.update(id, data)
      // Replace the old item in the array with the updated one
      setCategories(prev => prev.map(c => c.id === id ? updated : c))
      toast.success(`Category "${updated.name}" updated!`)
      return true
    } catch (err) {
      const apiError = err as ApiError
      toast.error(apiError.message)
      return false
    }
  }, [])

  // ---------- DELETE ----------
  const deleteCategory = useCallback(async (id: number): Promise<boolean> => {
    try {
      await categoryApi.remove(id)
      // Remove from local state without re-fetching
      setCategories(prev => prev.filter(c => c.id !== id))
      toast.success('Category deleted')
      return true
    } catch (err) {
      const apiError = err as ApiError
      toast.error(apiError.message)
      return false
    }
  }, [])

  // ---------- RETURN ----------
  // Everything the component needs, in one clean object
  return {
    categories,
    loading,
    error,
    refetch: fetchCategories,      // let components manually trigger a refresh
    createCategory,
    updateCategory,
    deleteCategory,
  }
}
