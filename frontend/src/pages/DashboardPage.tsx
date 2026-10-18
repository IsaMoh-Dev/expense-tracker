import { useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts'
import {
  DollarSign, TrendingUp, Receipt, Tag, Calendar,
} from 'lucide-react'
import { useSummary } from '../hooks/useSummary'
import StatCard from '../components/ui/StatCard'
import { PageSpinner } from '../components/ui/Spinner'

/**
 * DASHBOARD PAGE
 *
 * Renders:
 *  1. Date range picker  — controls which period the stats cover
 *  2. Stat cards row     — total, count, average, categories
 *  3. Bar chart          — monthly spending for the selected year
 *  4. Pie chart          — spending split by category
 *  5. Category breakdown — table listing each category's total + %
 *
 * Data comes from useSummary() which calls GET /api/expenses/summary
 */

/** Format a number as currency: 1234.5 → "$1,234.50" */
function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(value)
}

// Fallback colors if a category has no color set
const FALLBACK_COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444',
  '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16',
]

export default function DashboardPage() {
  const {
    summary, loading, error,
    startDate, endDate, year,
    setStartDate, setEndDate, setYear,
  } = useSummary()

  // Track which year input is shown
  const [yearInput, setYearInput] = useState(String(year))

  if (loading) return <PageSpinner />

  if (error) {
    return (
      <div className="p-6">
        <div className="card border-red-200 bg-red-50">
          <p className="text-red-600 font-medium">Failed to load dashboard</p>
          <p className="text-red-500 text-sm mt-1">{error}</p>
        </div>
      </div>
    )
  }

  if (!summary) return null

  // Prepare pie chart data — recharts needs { name, value }
  const pieData = summary.categoryBreakdowns.map((b, i) => ({
    name: b.categoryName,
    value: Number(b.total),
    color: b.categoryColor ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length],
  }))

  // Prepare bar chart data — recharts needs { name, total }
  const barData = summary.monthlyTotals.map(m => ({
    name: m.monthName.slice(0, 3),   // "January" → "Jan"
    total: Number(m.total),
  }))

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">

      {/* ── PAGE HEADER ─────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Your spending overview at a glance
          </p>
        </div>

        {/* Date range filter */}
        <div className="flex flex-wrap items-center gap-2">
          <Calendar size={16} className="text-gray-400" />
          <input
            type="date"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            className="form-input w-auto text-sm"
            aria-label="Start date"
          />
          <span className="text-gray-400 text-sm">to</span>
          <input
            type="date"
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
            className="form-input w-auto text-sm"
            aria-label="End date"
          />
        </div>
      </div>

      {/* ── STAT CARDS ──────────────────────────────────────── */}
      {/*
        CSS Grid: 1 column on mobile, 2 on tablet, 4 on desktop.
        Each StatCard is an independent component — easy to add/remove.
      */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Spent"
          value={formatCurrency(summary.totalAmount)}
          icon={<DollarSign size={22} />}
          iconBg="bg-blue-100"
          iconColor="text-blue-600"
          subtitle={`${startDate} — ${endDate}`}
        />
        <StatCard
          label="Transactions"
          value={String(summary.expenseCount)}
          icon={<Receipt size={22} />}
          iconBg="bg-emerald-100"
          iconColor="text-emerald-600"
          subtitle="recorded expenses"
        />
        <StatCard
          label="Average Expense"
          value={formatCurrency(summary.averageAmount)}
          icon={<TrendingUp size={22} />}
          iconBg="bg-violet-100"
          iconColor="text-violet-600"
          subtitle="per transaction"
        />
        <StatCard
          label="Categories Used"
          value={String(summary.categoryBreakdowns.length)}
          icon={<Tag size={22} />}
          iconBg="bg-amber-100"
          iconColor="text-amber-600"
          subtitle="spending areas"
        />
      </div>

      {/* ── CHARTS ROW ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* BAR CHART — monthly totals (takes 2/3 of the row) */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-800">
              Monthly Spending
            </h2>
            {/* Year selector */}
            <input
              type="number"
              value={yearInput}
              min={2000}
              max={2100}
              onChange={e => setYearInput(e.target.value)}
              onBlur={() => {
                const y = parseInt(yearInput)
                if (!isNaN(y) && y > 2000) setYear(y)
              }}
              className="form-input w-24 text-sm"
              aria-label="Year for monthly chart"
            />
          </div>

          {barData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
              No data for {year}
            </div>
          ) : (
            /*
              ResponsiveContainer → makes the chart fill its parent div width.
              Without this, Recharts has a fixed pixel width.
              width="100%" height={280} is the standard pattern.
            */
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={barData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                {/* Grid lines behind the bars */}
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />

                {/* X axis — month abbreviations */}
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  axisLine={false}
                  tickLine={false}
                />

                {/* Y axis — dollar amounts, abbreviated */}
                <YAxis
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={v => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
                />

                {/* Tooltip — appears on hover */}
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value), 'Total']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.07)',
                  }}
                />

                {/* The actual bars */}
                <Bar
                  dataKey="total"
                  fill="#3b82f6"
                  radius={[4, 4, 0, 0]}   // rounded top corners
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* PIE CHART — category breakdown (takes 1/3 of the row) */}
        <div className="card">
          <h2 className="text-base font-semibold text-gray-800 mb-4">
            By Category
          </h2>

          {pieData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
              No expenses in this period
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}    // donut hole
                  outerRadius={85}
                  paddingAngle={2}    // small gap between slices
                  dataKey="value"
                >
                  {/* Each slice gets its category color */}
                  {pieData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value), 'Spent']}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => (
                    <span style={{ fontSize: '11px', color: '#6b7280' }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* ── CATEGORY BREAKDOWN TABLE ─────────────────────────── */}
      {summary.categoryBreakdowns.length > 0 && (
        <div className="card">
          <h2 className="text-base font-semibold text-gray-800 mb-4">
            Category Breakdown
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 px-3 text-gray-500 font-medium">Category</th>
                  <th className="text-right py-2 px-3 text-gray-500 font-medium">Amount</th>
                  <th className="text-right py-2 px-3 text-gray-500 font-medium">Share</th>
                  <th className="py-2 px-3"></th>
                </tr>
              </thead>
              <tbody>
                {summary.categoryBreakdowns.map((b, i) => {
                  const color = b.categoryColor ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length]
                  return (
                    <tr
                      key={b.categoryId}
                      className="border-b border-gray-50 hover:bg-gray-50 transition-colors"
                    >
                      {/* Color dot + name */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: color }}
                          />
                          <span className="font-medium text-gray-800">
                            {b.categoryName}
                          </span>
                        </div>
                      </td>

                      {/* Total amount */}
                      <td className="py-3 px-3 text-right tabular-nums font-semibold text-gray-900">
                        {formatCurrency(b.total)}
                      </td>

                      {/* Percentage */}
                      <td className="py-3 px-3 text-right tabular-nums text-gray-500">
                        {b.percentage.toFixed(1)}%
                      </td>

                      {/* Progress bar */}
                      <td className="py-3 px-3 w-32">
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${b.percentage}%`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
