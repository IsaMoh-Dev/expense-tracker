import { useState, useCallback } from 'react'
import { Plus, Pencil, Trash2, Tag } from 'lucide-react'
import { useCategories } from '../hooks/useCategories'
import Modal from '../components/ui/Modal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState from '../components/ui/EmptyState'
import { PageSpinner } from '../components/ui/Spinner'
import type { CategoryResponse, CategoryRequest } from '../types'

/**
 * CATEGORIES PAGE
 *
 * Features:
 *  1. Grid of category cards — color dot, name, expense count
 *  2. Create category modal with inline form
 *  3. Edit category modal (same form, pre-filled)
 *  4. Delete with ConfirmDialog (warns that expenses will also be deleted)
 *
 * Notice the pattern is identical to ExpensesPage:
 *   hook → data + actions
 *   local state → which modal is open, which item is selected
 * This consistent pattern is what makes React apps easy to reason about.
 */

// Preset color palette for the color picker
const COLOR_PRESETS = [
  '#ef4444', '#f97316', '#f59e0b', '#84cc16',
  '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6',
  '#ec4899', '#64748b', '#0ea5e9', '#14b8a6',
]

export default function CategoriesPage() {
  const {
    categories, loading, error,
    createCategory, updateCategory, deleteCategory,
  } = useCategories()

  // ── UI state ───────────────────────────────────────────────
  const [showAddModal, setShowAddModal]   = useState(false)
  const [editTarget, setEditTarget]       = useState<CategoryResponse | null>(null)
  const [deleteTarget, setDeleteTarget]   = useState<CategoryResponse | null>(null)
  const [isSubmitting, setIsSubmitting]   = useState(false)
  const [isDeleting, setIsDeleting]       = useState(false)

  // ── Handlers ───────────────────────────────────────────────
  const handleCreate = useCallback(async (data: CategoryRequest) => {
    setIsSubmitting(true)
    const ok = await createCategory(data)
    setIsSubmitting(false)
    if (ok) setShowAddModal(false)
  }, [createCategory])

  const handleUpdate = useCallback(async (data: CategoryRequest) => {
    if (!editTarget) return
    setIsSubmitting(true)
    const ok = await updateCategory(editTarget.id, data)
    setIsSubmitting(false)
    if (ok) setEditTarget(null)
  }, [editTarget, updateCategory])

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    const ok = await deleteCategory(deleteTarget.id)
    setIsDeleting(false)
    if (ok) setDeleteTarget(null)
  }, [deleteTarget, deleteCategory])

  // ── Render ─────────────────────────────────────────────────
  if (loading) return <PageSpinner />

  if (error) {
    return (
      <div className="p-6">
        <div className="card border-red-200 bg-red-50">
          <p className="text-red-600 font-medium">Failed to load categories</p>
          <p className="text-red-500 text-sm mt-1">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">

      {/* ── HEADER ──────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Categories</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Organise your expenses into groups
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={16} />
          New Category
        </button>
      </div>

      {/* ── GRID ────────────────────────────────────────────── */}
      {categories.length === 0 ? (
        <EmptyState
          icon={<Tag size={32} />}
          title="No categories yet"
          description="Create your first category to start organising expenses."
          action={
            <button
              onClick={() => setShowAddModal(true)}
              className="btn-primary flex items-center gap-2"
            >
              <Plus size={16} />
              New Category
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map(cat => (
            <CategoryCard
              key={cat.id}
              category={cat}
              onEdit={() => setEditTarget(cat)}
              onDelete={() => setDeleteTarget(cat)}
            />
          ))}
        </div>
      )}

      {/* ── ADD MODAL ───────────────────────────────────────── */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="New Category"
        size="sm"
      >
        <CategoryForm
          onSubmit={handleCreate}
          onCancel={() => setShowAddModal(false)}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* ── EDIT MODAL ──────────────────────────────────────── */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Category"
        size="sm"
      >
        <CategoryForm
          category={editTarget}
          onSubmit={handleUpdate}
          onCancel={() => setEditTarget(null)}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* ── DELETE CONFIRM ──────────────────────────────────── */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Category"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.name}"? This will also permanently delete all ${deleteTarget.expenseCount} expense${deleteTarget.expenseCount !== 1 ? 's' : ''} in this category.`
            : ''
        }
        confirmLabel="Delete Category"
        isLoading={isDeleting}
        variant="danger"
      />
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// CATEGORY CARD
// ─────────────────────────────────────────────────────────────
interface CategoryCardProps {
  category: CategoryResponse
  onEdit: () => void
  onDelete: () => void
}

function CategoryCard({ category, onEdit, onDelete }: CategoryCardProps) {
  const color = category.color ?? '#94a3b8'

  return (
    <div className="card group flex items-center gap-4 transition-shadow hover:shadow-md">
      {/* Color circle */}
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-white text-lg font-bold"
        style={{ backgroundColor: color }}
      >
        {/* Show icon char if set, otherwise first letter of name */}
        {category.icon ?? category.name.charAt(0).toUpperCase()}
      </div>

      {/* Name + count */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 truncate">{category.name}</p>
        <p className="text-xs text-gray-400 mt-0.5">
          {category.expenseCount} expense{category.expenseCount !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Actions — visible on hover */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={onEdit}
          aria-label={`Edit ${category.name}`}
          className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
        >
          <Pencil size={15} />
        </button>
        <button
          onClick={onDelete}
          aria-label={`Delete ${category.name}`}
          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// CATEGORY FORM (inline — no separate file needed, it's simple)
// ─────────────────────────────────────────────────────────────
interface CategoryFormProps {
  category?: CategoryResponse | null
  onSubmit: (data: CategoryRequest) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

function CategoryForm({ category, onSubmit, onCancel, isLoading }: CategoryFormProps) {
  const [name, setName]       = useState(category?.name ?? '')
  const [color, setColor]     = useState(category?.color ?? COLOR_PRESETS[0])
  const [icon, setIcon]       = useState(category?.icon ?? '')
  const [nameError, setNameError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setNameError('Name is required')
      return
    }
    if (name.trim().length < 2) {
      setNameError('Name must be at least 2 characters')
      return
    }
    await onSubmit({ name: name.trim(), color, icon: icon.trim() || undefined })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">

      {/* Name */}
      <div>
        <label htmlFor="cat-name" className="form-label">
          Name <span className="text-red-500">*</span>
        </label>
        <input
          id="cat-name"
          type="text"
          value={name}
          onChange={e => { setName(e.target.value); setNameError('') }}
          placeholder="e.g. Food & Dining"
          maxLength={100}
          aria-invalid={Boolean(nameError)}
          className={`form-input ${nameError ? 'border-red-400' : ''}`}
        />
        {nameError && <p className="form-error">{nameError}</p>}
      </div>

      {/* Color picker */}
      <div>
        <label className="form-label">Colour</label>
        <div className="flex flex-wrap gap-2 mt-1">
          {COLOR_PRESETS.map(preset => (
            <button
              key={preset}
              type="button"
              onClick={() => setColor(preset)}
              aria-label={`Select colour ${preset}`}
              className={`w-7 h-7 rounded-full transition-transform hover:scale-110 ${
                color === preset ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : ''
              }`}
              style={{ backgroundColor: preset }}
            />
          ))}
          {/* Custom hex input */}
          <input
            type="color"
            value={color}
            onChange={e => setColor(e.target.value)}
            aria-label="Custom colour"
            className="w-7 h-7 rounded-full cursor-pointer border border-gray-200 p-0.5 overflow-hidden"
            title="Pick a custom colour"
          />
        </div>

        {/* Preview */}
        <div className="mt-3 flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg"
            style={{ backgroundColor: color }}
          />
          <span className="text-xs text-gray-500 font-mono">{color}</span>
        </div>
      </div>

      {/* Icon (optional short text / emoji) */}
      <div>
        <label htmlFor="cat-icon" className="form-label">
          Icon <span className="text-gray-400 font-normal">(optional emoji or letter)</span>
        </label>
        <input
          id="cat-icon"
          type="text"
          value={icon}
          onChange={e => setIcon(e.target.value)}
          placeholder="🍔 or F"
          maxLength={4}
          className="form-input w-24"
        />
      </div>

      {/* Buttons */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} disabled={isLoading} className="btn-secondary">
          Cancel
        </button>
        <button
          type="submit"
          disabled={isLoading}
          className="btn-primary flex items-center gap-2"
        >
          {isLoading && (
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
            </svg>
          )}
          {category ? 'Save Changes' : 'Create Category'}
        </button>
      </div>
    </form>
  )
}
