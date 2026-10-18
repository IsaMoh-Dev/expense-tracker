import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import type { ExpenseResponse, ExpenseRequest, CategoryResponse } from '../types'
import Spinner from './ui/Spinner'

/**
 * EXPENSE FORM — handles both CREATE and EDIT.
 *
 * PATTERN: Single form component, two modes.
 * If `expense` prop is provided → edit mode (pre-fills fields).
 * If `expense` is null/undefined → create mode (empty fields).
 *
 * Props:
 *  expense     → existing expense for edit mode (null = create mode)
 *  categories  → list of categories for the dropdown
 *  onSubmit    → called with ExpenseRequest when form is valid
 *  onCancel    → called when user cancels
 *  isLoading   → shows spinner on submit button while API call is in flight
 */
interface ExpenseFormProps {
  expense?: ExpenseResponse | null
  categories: CategoryResponse[]
  onSubmit: (data: ExpenseRequest) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

/** Local form state — all strings because HTML inputs are always strings */
interface FormState {
  amount: string
  description: string
  date: string
  notes: string
  categoryId: string
}

/** Validation errors — same keys as FormState */
interface FormErrors {
  amount?: string
  description?: string
  date?: string
  categoryId?: string
}

export default function ExpenseForm({
  expense,
  categories,
  onSubmit,
  onCancel,
  isLoading = false,
}: ExpenseFormProps) {
  const isEditMode = Boolean(expense)

  // ---------- INITIALIZE FORM STATE ----------
  /**
   * In edit mode: pre-fill from the existing expense.
   * In create mode: sensible defaults (today's date, empty fields).
   *
   * format(new Date(), 'yyyy-MM-dd') → "2024-01-15"
   * HTML <input type="date"> requires exactly this format.
   */
  const [form, setForm] = useState<FormState>({
    amount: expense ? String(expense.amount) : '',
    description: expense?.description ?? '',
    date: expense?.date ?? format(new Date(), 'yyyy-MM-dd'),
    notes: expense?.notes ?? '',
    categoryId: expense ? String(expense.categoryId) : '',
  })

  const [errors, setErrors] = useState<FormErrors>({})

  // If the expense prop changes (e.g. user clicks edit on a different row),
  // reset the form to the new expense's data
  useEffect(() => {
    if (expense) {
      setForm({
        amount: String(expense.amount),
        description: expense.description,
        date: expense.date,
        notes: expense.notes ?? '',
        categoryId: String(expense.categoryId),
      })
    }
  }, [expense])

  // ---------- CHANGE HANDLER ----------
  /**
   * Generic change handler — works for all inputs.
   * [e.target.name] uses computed property name to update the right field.
   * e.g. input name="amount" → setForm({ ...form, amount: "25.50" })
   *
   * We also clear the error for that field as the user types.
   */
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    if (errors[name as keyof FormErrors]) {
      setErrors(prev => ({ ...prev, [name]: undefined }))
    }
  }

  // ---------- CLIENT-SIDE VALIDATION ----------
  /**
   * We validate before hitting the API to give instant feedback.
   * The backend ALSO validates (Bean Validation), so this is double protection.
   * Returns true if valid, false if there are errors.
   */
  const validate = (): boolean => {
    const newErrors: FormErrors = {}

    const amount = parseFloat(form.amount)
    if (!form.amount.trim()) {
      newErrors.amount = 'Amount is required'
    } else if (isNaN(amount) || amount <= 0) {
      newErrors.amount = 'Amount must be a positive number'
    } else if (!/^\d+(\.\d{1,2})?$/.test(form.amount.trim())) {
      newErrors.amount = 'Max 2 decimal places'
    }

    if (!form.description.trim()) {
      newErrors.description = 'Description is required'
    } else if (form.description.trim().length > 255) {
      newErrors.description = 'Max 255 characters'
    }

    if (!form.date) {
      newErrors.date = 'Date is required'
    } else if (form.date > format(new Date(), 'yyyy-MM-dd')) {
      newErrors.date = 'Date cannot be in the future'
    }

    if (!form.categoryId) {
      newErrors.categoryId = 'Category is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0  // valid if no errors
  }

  // ---------- SUBMIT ----------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()  // prevent browser from reloading the page

    if (!validate()) return  // stop if client validation fails

    // Convert form strings → proper types for the API
    const payload: ExpenseRequest = {
      amount: parseFloat(form.amount),
      description: form.description.trim(),
      date: form.date,
      notes: form.notes.trim() || undefined,
      categoryId: parseInt(form.categoryId),
    }

    await onSubmit(payload)
  }

  // ---------- RENDER ----------
  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">

      {/* ── AMOUNT + DATE (side by side on wider screens) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

        {/* Amount */}
        <div>
          <label htmlFor="amount" className="form-label">
            Amount <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            {/* Dollar sign prefix */}
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
              $
            </span>
            <input
              id="amount"
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              value={form.amount}
              onChange={handleChange}
              placeholder="0.00"
              aria-describedby={errors.amount ? 'amount-error' : undefined}
              aria-invalid={Boolean(errors.amount)}
              className={`form-input pl-7 ${errors.amount ? 'border-red-400 focus:ring-red-400' : ''}`}
            />
          </div>
          {errors.amount && (
            <p id="amount-error" className="form-error">{errors.amount}</p>
          )}
        </div>

        {/* Date */}
        <div>
          <label htmlFor="date" className="form-label">
            Date <span className="text-red-500">*</span>
          </label>
          <input
            id="date"
            name="date"
            type="date"
            value={form.date}
            max={format(new Date(), 'yyyy-MM-dd')}  // can't pick future dates
            onChange={handleChange}
            aria-describedby={errors.date ? 'date-error' : undefined}
            aria-invalid={Boolean(errors.date)}
            className={`form-input ${errors.date ? 'border-red-400 focus:ring-red-400' : ''}`}
          />
          {errors.date && (
            <p id="date-error" className="form-error">{errors.date}</p>
          )}
        </div>
      </div>

      {/* ── DESCRIPTION ── */}
      <div>
        <label htmlFor="description" className="form-label">
          Description <span className="text-red-500">*</span>
        </label>
        <input
          id="description"
          name="description"
          type="text"
          value={form.description}
          onChange={handleChange}
          placeholder="e.g. Lunch at restaurant"
          maxLength={255}
          aria-describedby={errors.description ? 'desc-error' : undefined}
          aria-invalid={Boolean(errors.description)}
          className={`form-input ${errors.description ? 'border-red-400 focus:ring-red-400' : ''}`}
        />
        {errors.description && (
          <p id="desc-error" className="form-error">{errors.description}</p>
        )}
      </div>

      {/* ── CATEGORY ── */}
      <div>
        <label htmlFor="categoryId" className="form-label">
          Category <span className="text-red-500">*</span>
        </label>
        <select
          id="categoryId"
          name="categoryId"
          value={form.categoryId}
          onChange={handleChange}
          aria-describedby={errors.categoryId ? 'cat-error' : undefined}
          aria-invalid={Boolean(errors.categoryId)}
          className={`form-input ${errors.categoryId ? 'border-red-400 focus:ring-red-400' : ''}`}
        >
          <option value="">Select a category...</option>
          {categories.map(cat => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        {errors.categoryId && (
          <p id="cat-error" className="form-error">{errors.categoryId}</p>
        )}
      </div>

      {/* ── NOTES (optional) ── */}
      <div>
        <label htmlFor="notes" className="form-label">
          Notes
          <span className="ml-1 text-gray-400 font-normal">(optional)</span>
        </label>
        <textarea
          id="notes"
          name="notes"
          value={form.notes}
          onChange={handleChange}
          placeholder="Any extra details..."
          rows={3}
          maxLength={1000}
          className="form-input resize-none"
        />
        {/* Character counter */}
        <p className="text-xs text-gray-400 mt-1 text-right">
          {form.notes.length}/1000
        </p>
      </div>

      {/* ── ACTION BUTTONS ── */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className="btn-secondary"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isLoading}
          className="btn-primary flex items-center gap-2 min-w-[100px] justify-center"
        >
          {isLoading && <Spinner size="sm" />}
          {isEditMode ? 'Save Changes' : 'Add Expense'}
        </button>
      </div>
    </form>
  )
}
