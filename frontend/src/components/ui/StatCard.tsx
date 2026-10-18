import type { ReactNode } from 'react'

/**
 * STAT CARD — dashboard metric tile
 *
 * Displays a single key metric with:
 *  - An icon (from lucide-react)
 *  - A label ("Total This Month")
 *  - A value ("$1,234.56")
 *  - An optional trend indicator (+ green / - red)
 *
 * Example:
 *  <StatCard
 *    label="Total Spent"
 *    value="$1,234.56"
 *    icon={<DollarSign />}
 *    iconBg="bg-blue-100"
 *    iconColor="text-blue-600"
 *  />
 */
interface StatCardProps {
  label: string
  value: string
  icon: ReactNode
  iconBg?: string    // Tailwind background class, e.g. "bg-blue-100"
  iconColor?: string // Tailwind text color class, e.g. "text-blue-600"
  trend?: {
    value: string    // e.g. "+12%" or "-5%"
    positive: boolean
  }
  subtitle?: string  // small text below value
}

export default function StatCard({
  label,
  value,
  icon,
  iconBg = 'bg-gray-100',
  iconColor = 'text-gray-600',
  trend,
  subtitle,
}: StatCardProps) {
  return (
    <div className="card flex items-start gap-4">
      {/* Icon circle */}
      <div className={`p-3 rounded-xl ${iconBg} flex-shrink-0`}>
        <span className={iconColor}>{icon}</span>
      </div>

      {/* Text content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-500 truncate">{label}</p>
        <p className="mt-1 text-2xl font-bold text-gray-900 tabular-nums">{value}</p>

        {/* Optional bottom row — trend or subtitle */}
        {(trend || subtitle) && (
          <div className="mt-1 flex items-center gap-2">
            {trend && (
              <span
                className={`text-xs font-semibold ${
                  trend.positive ? 'text-emerald-600' : 'text-red-500'
                }`}
              >
                {trend.value}
              </span>
            )}
            {subtitle && (
              <span className="text-xs text-gray-400">{subtitle}</span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
