import type { ReactNode } from 'react'

/**
 * EMPTY STATE — shown when a list has no items.
 * Much friendlier than showing nothing or "undefined".
 */
interface EmptyStateProps {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode  // optional button/link
}

export default function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="p-4 bg-gray-100 rounded-full text-gray-400 mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-gray-700">{title}</h3>
      {description && (
        <p className="mt-1 text-sm text-gray-500 max-w-sm">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
