import { useState, useCallback } from 'react'
import { Plus, Search, Filter, X, Pencil, Trash2, Receipt } from 'lucide-react'
import { format } from 'date-fns'
import { useExpenses } from '../hooks/useExpenses'
import { useCategories } from '../hooks/useCategories'
import ExpenseForm from '../components/ExpenseForm'
import Modal from '../components/ui/Modal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState from '../components/ui/EmptyState'
import { PageSpinner } from '../components/ui/Spinner'
import type { ExpenseResponse, ExpenseRequest } from '../types'

/**
 * EXPENSES PAGE
 *
 * Features:
 *  1. Full expense list (newest first)
 *  2. Live keyword search (debounced on input)
 *  3. Filter by category + date range
 *  4. Add expense → opens modal with ExpenseForm
 *  5. Edit expense → opens modal with ExpenseForm pre-filled
 *  6. Delete expense → opens ConfirmDialog then calls API
 *
 * STATE OWNERSHIP:
 *  - Data + filter state lives in useExpenses hook
 *  - UI state (which modal open, which expense selected) lives here
 *  This separation keeps the page clean — it only manages UI state.
 */

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value)
}

export default function ExpensesPage() {
  // ── Data & filter state from hook ──────────────────────────
  const {
    expenses, loading, error,
    filters, updateFilters, clearFilters,
    createExpense, updateExpense, deleteExpense,
  } = useExpenses()

  const { categories } = useCategories()

  // ── UI state ───────────────────────────────────────────────
  const [showAddModal, setShowAddModal]       = useState(false)
  const [editExpense, setEditExpense]         = useState<ExpenseResponse | null>(null)
  const [deleteTarget, setDeleteTarget]       = useState<ExpenseResponse | null>(null)
  const [isSubmitting, setIsSubmitting]       = useState(false)
  const [isDeleting, setIsDeleting]           = useState(false)
  const [showFilters, setShowFilters]         = useState(false)

  // ── Handlers ───────────────────────────────────────────────

  /** Create — called by ExpenseForm onSubmit */
  const handleCreate = useCallback(async (data: ExpenseRequest) => {
    setIsSubmitting(true)
    const ok = await createExpense(data)
    setIsSubmitting(false)
    if (ok) setShowAddModal(false)
  }, [createExpense])

  /** Edit — called by ExpenseForm onSubmit */
  const handleUpdate = useCallback(async (data: ExpenseRequest) => {
    if (!editExpense) return
    setIsSubmitting(true)
    const ok = await updateExpense(editExpense.id, data)
    setIsSubmitting(false)
    if (ok) setEditExpense(null)
  }, [editExpense, updateExpense])

  /** Delete — confirmed via ConfirmDialog */
  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    const ok = await deleteExpense(deleteTarget.id)
    setIsDeleting(false)
    if (ok) setDeleteTarget(null)
  }, [deleteTarget, deleteExpense])

  // ── Render ─────────────────────────────────────────────────
  if (loading) return <PageSpinner />

  if (error) {
    return (
      <div className="p-6">
        <div className="card border-red-200 bg-red-50">
          <p className="text-red-600 font-medium">Failed to load expenses</p>
          <p className="text-red-500 text-sm mt-1">{error}</p>
        </div>
      </div>
    )
  }

  const hasActiveFilters =
    filters.categoryId || filters.startDate || filters.endDate || filters.keyword

  return (
    <div className="p-6 space-y-5 max-w-7xl mx-auto">

      {/* ── HEADER ──────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {expenses.length} {expenses.length === 1 ? 'record' : 'records'}
            {hasActiveFilters && ' · filtered'}
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={16} />
          Add Expense
        </button>
      </div>

      {/* ── SEARCH + FILTER BAR ─────────────────────────────── */}
      <div className="card !p-4 space-y-3">
        <div className="flex gap-2">
          {/* Keyword search */}
          <div className="relative flex-1">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="search"
              placeholder="Search by description..."
              value={filters.keyword ?? ''}
              onChange={e => updateFilters({ keyword: e.target.value || undefined })}
              className="form-input pl-9 text-sm"
              aria-label="Search expenses"
            />
          </div>

          {/* Toggle filters panel */}
          <button
            onClick={() => setShowFilters(prev => !prev)}
            className={`btn-secondary flex items-center gap-2 text-sm ${
              showFilters ? 'ring-2 ring-blue-500 ring-offset-1' : ''
            }`}
          >
            <Filter size={15} />
            Filters
            {hasActiveFilters && (
              // Active filter badge
              <span className="ml-1 bg-blue-600 text-white text-xs rounded-full px-1.5 py-0.5">
                !
              </span>
            )}
          </button>

          {/* Clear all filters */}
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="btn-secondary flex items-center gap-1 text-sm text-gray-500"
              aria-label="Clear all filters"
            >
              <X size={14} />
              Clear
            </button>
          )}
        </div>

        {/* Expandable filter panel */}
        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-gray-100">

            {/* Category filter */}
            <div>
              <label className="form-label">Category</label>
              <select
                value={filters.categoryId ?? ''}
                onChange={e =>
                  updateFilters({ categoryId: e.target.value ? Number(e.target.value) : undefined })
                }
                className="form-input text-sm"
              >
                <option value="">All categories</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            {/* Start date */}
            <div>
              <label className="form-label">From</label>
              <input
                type="date"
                value={filters.startDate ?? ''}
                onChange={e => updateFilters({ startDate: e.target.value || undefined })}
                className="form-input text-sm"
              />
            </div>

            {/* End date */}
            <div>
              <label className="form-label">To</label>
              <input
                type="date"
                value={filters.endDate ?? ''}
                onChange={e => updateFilters({ endDate: e.target.value || undefined })}
                className="form-input text-sm"
              />
            </div>
          </div>
        )}
      </div>

      {/* ── EXPENSE LIST ────────────────────────────────────── */}
      {expenses.length === 0 ? (
        <EmptyState
          icon={<Receipt size={32} />}
          title="No expenses found"
          description={
            hasActiveFilters
              ? 'No expenses match your current filters. Try clearing them.'
              : 'Add your first expense to get started.'
          }
          action={
            !hasActiveFilters ? (
              <button
                onClick={() => setShowAddModal(true)}
                className="btn-primary flex items-center gap-2"
              >
                <Plus size={16} />
                Add Expense
              </button>
            ) : (
              <button onClick={clearFilters} className="btn-secondary">
                Clear Filters
              </button>
            )
          }
        />
      ) : (
        <div className="card !p-0 overflow-hidden">
          {/*
            Responsive table:
            - On mobile, horizontal scroll kicks in via overflow-x-auto
            - min-w-full ensures the table doesn't collapse on narrow screens
          */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100" role="table">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="py-3 px-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="py-3 px-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {expenses.map(expense => (
                  <ExpenseRow
                    key={expense.id}
                    expense={expense}
                    onEdit={() => setEditExpense(expense)}
                    onDelete={() => setDeleteTarget(expense)}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Table footer — total */}
          <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
            <span className="text-sm text-gray-500">
              {expenses.length} expense{expenses.length !== 1 ? 's' : ''}
            </span>
            <span className="text-sm font-bold text-gray-900">
              Total:{' '}
              {formatCurrency(expenses.reduce((sum, e) => sum + Number(e.amount), 0))}
            </span>
          </div>
        </div>
      )}

      {/* ── ADD MODAL ───────────────────────────────────────── */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Expense"
        size="md"
      >
        <ExpenseForm
          categories={categories}
          onSubmit={handleCreate}
          onCancel={() => setShowAddModal(false)}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* ── EDIT MODAL ──────────────────────────────────────── */}
      <Modal
        isOpen={Boolean(editExpense)}
        onClose={() => setEditExpense(null)}
        title="Edit Expense"
        size="md"
      >
        <ExpenseForm
          expense={editExpense}
          categories={categories}
          onSubmit={handleUpdate}
          onCancel={() => setEditExpense(null)}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* ── DELETE CONFIRM DIALOG ───────────────────────────── */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Expense"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.description}" (${formatCurrency(Number(deleteTarget.amount))})? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        isLoading={isDeleting}
        variant="danger"
      />
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// EXPENSE ROW — extracted as its own component.
// Keeps the table body clean and makes each row self-contained.
// ─────────────────────────────────────────────────────────────
interface ExpenseRowProps {
  expense: ExpenseResponse
  onEdit: () => void
  onDelete: () => void
}

function ExpenseRow({ expense, onEdit, onDelete }: ExpenseRowProps) {
  const color = expense.categoryColor ?? '#94a3b8'

  return (
    <tr className="hover:bg-gray-50 transition-colors group">

      {/* Date */}
      <td className="py-3 px-4 text-sm text-gray-500 whitespace-nowrap">
        {format(new Date(expense.date + 'T00:00:00'), 'MMM d, yyyy')}
      </td>

      {/* Description + optional notes */}
      <td className="py-3 px-4">
        <p className="text-sm font-medium text-gray-900 truncate max-w-xs">
          {expense.description}
        </p>
        {expense.notes && (
          <p className="text-xs text-gray-400 truncate max-w-xs mt-0.5">
            {expense.notes}
          </p>
        )}
      </td>

      {/* Category badge */}
      <td className="py-3 px-4">
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
          style={{
            backgroundColor: color + '20',   // hex color + 20 = 12% opacity
            color: color,
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: color }}
          />
          {expense.categoryName}
        </span>
      </td>

      {/* Amount */}
      <td className="py-3 px-4 text-right">
        <span className="text-sm font-bold text-gray-900 tabular-nums">
          {formatCurrency(Number(expense.amount))}
        </span>
      </td>

      {/* Actions — hidden until row is hovered */}
      <td className="py-3 px-4">
        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={onEdit}
            aria-label={`Edit ${expense.description}`}
            className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
          >
            <Pencil size={15} />
          </button>
          <button
            onClick={onDelete}
            aria-label={`Delete ${expense.description}`}
            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </td>
    </tr>
  )
}
