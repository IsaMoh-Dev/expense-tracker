/**
 * SPINNER — loading indicator
 *
 * Used anywhere we're waiting for an API response.
 * Accepts a 'size' prop so we can use it inline or full-page.
 */
interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizeMap = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-2',
  lg: 'h-12 w-12 border-4',
}

export default function Spinner({ size = 'md', className = '' }: SpinnerProps) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={`
        inline-block rounded-full
        border-gray-200 border-t-blue-600
        animate-spin
        ${sizeMap[size]}
        ${className}
      `}
    />
  )
}

/** Full-page centered loading state */
export function PageSpinner() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="flex flex-col items-center gap-3">
        <Spinner size="lg" />
        <p className="text-sm text-gray-500">Loading...</p>
      </div>
    </div>
  )
}
