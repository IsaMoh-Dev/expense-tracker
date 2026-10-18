import Modal from './Modal'
import Spinner from './Spinner'

/**
 * CONFIRM DIALOG — reusable "Are you sure?" modal.
 *
 * Used before destructive actions like deleting an expense or category.
 * Keeps delete logic clean — no inline confirmation UI needed.
 */
interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmLabel?: string
  isLoading?: boolean
  variant?: 'danger' | 'warning'
}

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  isLoading = false,
  variant = 'danger',
}: ConfirmDialogProps) {
  const confirmClass =
    variant === 'danger'
      ? 'btn-danger'
      : 'bg-yellow-500 hover:bg-yellow-600 text-white font-medium px-4 py-2 rounded-lg transition-colors'

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <p className="text-sm text-gray-600">{message}</p>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          onClick={onClose}
          disabled={isLoading}
          className="btn-secondary"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={isLoading}
          className={`${confirmClass} flex items-center gap-2`}
        >
          {isLoading && <Spinner size="sm" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
