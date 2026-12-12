'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Plus, TrendingUp, TrendingDown, Wallet, Percent,
  ArrowLeftRight, RefreshCw, ChevronRight, Repeat,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { StatCard } from '@/components/ui/StatCard';
import { Modal } from '@/components/ui/Modal';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { PageSpinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { CategoryIcon, TransactionTypeIcon } from '@/components/ui/CategoryIcon';
import { analyticsApi, transactionsApi } from '@/lib/api';
import type { AnalyticsOverviewResponse, TransactionRequest, TransactionResponse } from '@/types';
import { formatCurrency, formatCompactCurrency } from '@/lib/format';
import { getChartTheme } from '@/lib/chartTheme';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import toast from 'react-hot-toast';
import { format, startOfMonth } from 'date-fns';
import Link from 'next/link';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  CartesianGrid, PieChart, Pie, Cell, Legend, LineChart, Line,
} from 'recharts';

const COLORS = ['#6366f1','#10b981','#f59e0b','#3b82f6','#ec4899','#14b8a6','#f97316','#8b5cf6'];

export default function DashboardPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const chart = getChartTheme(isDark);

  const currency = user?.currency ?? 'USD';
  const fmt  = (v: number) => formatCurrency(v, currency);
  const fmtC = (v: number) => formatCompactCurrency(v, currency);

  const [data, setData]           = useState<AnalyticsOverviewResponse | null>(null);
  const [loading, setLoading]     = useState(true);
  const [addOpen, setAddOpen]     = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const today = new Date();
  const startDate = format(startOfMonth(today), 'yyyy-MM-dd');
  const endDate   = format(today, 'yyyy-MM-dd');

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true); else setRefreshing(true);
    try { setData(await analyticsApi.overview({ startDate, endDate })); }
    catch { /* show empty state */ }
    finally { setLoading(false); setRefreshing(false); }
  }, [startDate, endDate]);

  useEffect(() => { load(); }, [load]);

  const handleAddTransaction = async (req: TransactionRequest) => {
    await transactionsApi.create(req);
    toast.success('Transaction added!');
    setAddOpen(false);
    load(true);
  };

  if (loading) return (
    <RequireAuth><AppShell title="Dashboard"><PageSpinner /></AppShell></RequireAuth>
  );

  const cashflow    = data?.monthlyCashflow ?? [];
  const catBreakdown = data?.categoryBreakdowns ?? [];
  const dailyTrend  = data?.dailyTrend ?? [];
  const recent      = data?.recentTransactions ?? [];
  const upcoming    = data?.upcomingRecurring ?? [];

  const greeting = today.getHours() < 12 ? 'morning' : today.getHours() < 18 ? 'afternoon' : 'evening';

  return (
    <RequireAuth>
      <AppShell
        title="Dashboard"
        actions={
          <button className="btn-primary" onClick={() => setAddOpen(true)}>
            <Plus size={16} /> Add Transaction
          </button>
        }
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Good {greeting}, {user?.fullName?.split(' ')[0]}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {format(today, 'EEEE, MMMM d, yyyy')} · Month-to-date overview
            </p>
          </div>
          <button
            className="btn-secondary gap-1.5 text-xs"
            onClick={() => load(true)}
            disabled={refreshing}
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard title="Net Balance"    value={fmtC(data?.totalBalance ?? 0)}  icon={<Wallet size={20} />}      color="indigo" />
          <StatCard title="Income"         value={fmtC(data?.periodIncome ?? 0)}  icon={<TrendingDown size={20} />} color="emerald"
            trend={{ value: data?.incomeChangePct ?? null, label: 'vs last month' }} />
          <StatCard title="Expenses"       value={fmtC(data?.periodExpense ?? 0)} icon={<TrendingUp size={20} />}  color="rose"
            trend={{ value: data?.expenseChangePct ?? null, label: 'vs last month' }} />
          <StatCard title="Savings Rate"   value={`${(data?.savingsRatePct ?? 0).toFixed(1)}%`}
            subtitle={`Net ${fmtC(data?.netSavings ?? 0)}`}  icon={<Percent size={20} />}      color="violet" />
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          {/* Cashflow bar */}
          <div className="card p-5 lg:col-span-2">
            <p className="section-title mb-4">Monthly Cashflow — {today.getFullYear()}</p>
            {cashflow.length === 0 ? (
              <EmptyState title="No cashflow data" description="Add transactions to see the chart." />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={cashflow} barCategoryGap="30%" barGap={3}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                  <XAxis dataKey="monthName" tick={chart.tickStyle} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={fmtC} tick={chart.tickStyle} axisLine={false} tickLine={false} width={62} />
                  <Tooltip formatter={(v: number) => [fmt(v)]} contentStyle={chart.tooltipStyle} cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }} />
                  <Bar dataKey="income"  name="Income"  fill="#10b981" radius={[4,4,0,0]} />
                  <Bar dataKey="expense" name="Expense" fill="#f43f5e" radius={[4,4,0,0]} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={chart.legendStyle} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Pie */}
          <div className="card p-5">
            <p className="section-title mb-4">Expenses by Category</p>
            {catBreakdown.length === 0 ? (
              <EmptyState title="No expense data" />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={catBreakdown} dataKey="total" nameKey="categoryName"
                    cx="50%" cy="45%" innerRadius={48} outerRadius={80} paddingAngle={3}>
                    {catBreakdown.map((e, i) => (
                      <Cell key={e.categoryId} fill={e.categoryColor ?? COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => [fmt(v)]} contentStyle={chart.tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Daily trend + Top categories */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          <div className="card p-5 lg:col-span-2">
            <p className="section-title mb-4">Daily Spending — {format(today, 'MMMM yyyy')}</p>
            {dailyTrend.length === 0 ? (
              <EmptyState title="No data yet" />
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                  <XAxis dataKey="date" tick={{ ...chart.tickStyle, fontSize: 10 }} axisLine={false} tickLine={false}
                    tickFormatter={(d) => { try { return new Date(d + 'T00:00:00').getDate().toString(); } catch { return d; }}} />
                  <YAxis tickFormatter={fmtC} tick={{ ...chart.tickStyle, fontSize: 10 }} axisLine={false} tickLine={false} width={52} />
                  <Tooltip formatter={(v: number) => [fmt(v)]} contentStyle={chart.tooltipStyle} />
                  <Line type="monotone" dataKey="expense" stroke="#f43f5e" strokeWidth={2} dot={false} name="Expense" />
                  <Line type="monotone" dataKey="income"  stroke="#10b981" strokeWidth={2} dot={false} name="Income" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="card p-5">
            <p className="section-title mb-4">Top Categories</p>
            {catBreakdown.length === 0 ? (
              <EmptyState title="No data" />
            ) : (
              <ul className="space-y-3">
                {catBreakdown.slice(0, 6).map((c) => (
                  <li key={c.categoryId} className="flex items-center gap-2.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: c.categoryColor ?? '#94a3b8' }} />
                    <span className="text-xs text-slate-600 dark:text-slate-400 flex-1 truncate">{c.categoryName}</span>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{fmtC(c.total)}</span>
                    <span className="text-xs text-slate-400 w-9 text-right">{c.percentage.toFixed(0)}%</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Upcoming recurring + Recent transactions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          {/* Upcoming Recurring */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="section-title">Upcoming Recurring</p>
              <Link href="/recurring" className="flex items-center gap-0.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                Manage <ChevronRight size={13} />
              </Link>
            </div>
            {upcoming.length === 0 ? (
              <EmptyState
                icon={<Repeat size={20} />}
                title="No upcoming rules"
                description="Set up recurring transactions to automate your finances."
              />
            ) : (
              <ul className="space-y-2.5">
                {upcoming.map((r) => (
                  <li key={r.id} className="flex items-center gap-2.5">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs"
                      style={{ backgroundColor: (r.categoryColor ?? '#6366f1') + '20', color: r.categoryColor ?? '#6366f1' }}
                    >
                      <Repeat size={14} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">{r.description}</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">{r.nextRunDate}</p>
                    </div>
                    <span className={`text-xs font-bold shrink-0 ${r.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {r.type === 'INCOME' ? '+' : '-'}{fmtC(r.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Recent transactions */}
          <div className="card p-5 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <p className="section-title">Recent Transactions</p>
              <Link href="/transactions" className="flex items-center gap-0.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                View all <ChevronRight size={13} />
              </Link>
            </div>
            {recent.length === 0 ? (
              <EmptyState
                icon={<ArrowLeftRight size={22} />}
                title="No transactions yet"
                description="Add your first transaction to get started."
                action={
                  <button className="btn-primary" onClick={() => setAddOpen(true)}>
                    <Plus size={16} /> Add Transaction
                  </button>
                }
              />
            ) : (
              <div className="space-y-1">
                {recent.map((tx: TransactionResponse) => (
                  <div key={tx.id} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-[#21262d] transition-colors">
                    <CategoryIcon icon={tx.categoryIcon} color={tx.categoryColor} size={16} className="h-9 w-9" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{tx.description}</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">{tx.categoryName} · {tx.date}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <TransactionTypeIcon type={tx.type} size={14} />
                      <span className={`text-sm font-bold ${tx.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {fmt(tx.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New Transaction" size="md">
          <TransactionForm onSave={handleAddTransaction} onCancel={() => setAddOpen(false)} />
        </Modal>
      </AppShell>
    </RequireAuth>
  );
}
