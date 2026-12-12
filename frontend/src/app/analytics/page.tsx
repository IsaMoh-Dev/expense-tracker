'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { PageSpinner } from '@/components/ui/Spinner';
import { analyticsApi } from '@/lib/api';
import type { AnalyticsOverviewResponse } from '@/types';
import { formatCurrency, formatCompactCurrency } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { format, startOfYear, endOfYear, startOfMonth } from 'date-fns';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  CartesianGrid, PieChart, Pie, Cell, Legend, AreaChart, Area,
} from 'recharts';

const COLORS = ['#6366f1','#10b981','#f59e0b','#3b82f6','#ec4899','#14b8a6','#f97316','#8b5cf6'];

export default function AnalyticsPage() {
  const { user } = useAuth();
  const currency = user?.currency ?? 'USD';
  const fmt  = (v: number) => formatCurrency(v, currency);
  const fmtC = (v: number) => formatCompactCurrency(v, currency);
  const today = new Date();
  const [year, setYear]           = useState(today.getFullYear());
  const [rangeMode, setRangeMode] = useState<'month'|'year'>('year');
  const [data, setData]           = useState<AnalyticsOverviewResponse | null>(null);
  const [loading, setLoading]     = useState(true);

  const startDate = rangeMode === 'year'
    ? format(startOfYear(new Date(year, 0, 1)), 'yyyy-MM-dd')
    : format(startOfMonth(today), 'yyyy-MM-dd');
  const endDate = rangeMode === 'year'
    ? format(endOfYear(new Date(year, 0, 1)), 'yyyy-MM-dd')
    : format(today, 'yyyy-MM-dd');

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await analyticsApi.overview({ startDate, endDate, year }); setData(res); }
    finally { setLoading(false); }
  }, [startDate, endDate, year]);

  useEffect(() => { load(); }, [load]);

  const cashflow    = data?.monthlyCashflow ?? [];
  const catBreak    = data?.categoryBreakdowns ?? [];
  const daily       = data?.dailyTrend ?? [];

  return (
    <RequireAuth>
      <AppShell title="Analytics">
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="flex gap-1 p-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
            {(['month','year'] as const).map((m) => (
              <button key={m} onClick={() => setRangeMode(m)}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${rangeMode===m?'bg-indigo-600 text-white shadow-sm':'text-slate-500 dark:text-slate-400'}`}>
                {m === 'month' ? 'This Month' : 'Full Year'}
              </button>
            ))}
          </div>
          {rangeMode === 'year' && (
            <div className="flex items-center gap-2">
              <button className="btn-ghost p-1.5" onClick={() => setYear(y => y-1)}>‹</button>
              <span className="font-semibold text-slate-900 dark:text-slate-100 w-12 text-center">{year}</span>
              <button className="btn-ghost p-1.5" onClick={() => setYear(y => y+1)}>›</button>
            </div>
          )}
        </div>

        {loading ? <PageSpinner /> : (
          <div className="space-y-5">
            {/* KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label:'Total Income',   value:fmtC(data?.periodIncome??0),   cls:'text-emerald-600 dark:text-emerald-400' },
                { label:'Total Expenses', value:fmtC(data?.periodExpense??0),  cls:'text-rose-600 dark:text-rose-400' },
                { label:'Net Savings',    value:fmtC(data?.netSavings??0),     cls:(data?.netSavings??0)>=0?'text-indigo-600 dark:text-indigo-400':'text-rose-600 dark:text-rose-400' },
                { label:'Savings Rate',   value:`${(data?.savingsRatePct??0).toFixed(1)}%`, cls:'text-violet-600 dark:text-violet-400' },
              ].map((k) => (
                <div key={k.label} className="card p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{k.label}</p>
                  <p className={`text-2xl font-bold mt-1.5 ${k.cls}`}>{k.value}</p>
                </div>
              ))}
            </div>

            {/* Monthly cashflow bar */}
            {cashflow.length > 0 && (
              <div className="card p-5">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">Income vs Expense by Month</p>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={cashflow} barCategoryGap="30%" barGap={3}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" vertical={false} />
                    <XAxis dataKey="monthName" tick={{fontSize:11}} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={fmtC} tick={{fontSize:11}} axisLine={false} tickLine={false} width={65} />
                    <Tooltip formatter={(v:number) => fmt(v)} contentStyle={{borderRadius:12,border:'none',fontSize:12}} />
                    <Legend iconType="circle" iconSize={8} />
                    <Bar dataKey="income"  name="Income"  fill="#10b981" radius={[4,4,0,0]} />
                    <Bar dataKey="expense" name="Expense" fill="#f43f5e" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Net savings area + category breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {cashflow.length > 0 && (
                <div className="card p-5">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">Net Savings Trend</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={cashflow}>
                      <defs>
                        <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0.03}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" vertical={false} />
                      <XAxis dataKey="monthName" tick={{fontSize:10}} axisLine={false} tickLine={false} />
                      <YAxis tickFormatter={fmtC} tick={{fontSize:10}} axisLine={false} tickLine={false} width={60} />
                      <Tooltip formatter={(v:number) => fmt(v)} contentStyle={{borderRadius:12,border:'none',fontSize:12}} />
                      <Area type="monotone" dataKey="net" name="Net" stroke="#6366f1" strokeWidth={2} fill="url(#netGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}

              {catBreak.length > 0 && (
                <div className="card p-5">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">Expense Breakdown by Category</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={catBreak} dataKey="total" nameKey="categoryName" cx="50%" cy="50%" innerRadius={45} outerRadius={80} paddingAngle={3}>
                        {catBreak.map((e,i) => <Cell key={e.categoryId} fill={e.categoryColor ?? COLORS[i%COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v:number) => fmt(v)} contentStyle={{borderRadius:12,border:'none',fontSize:12}} />
                      <Legend iconType="circle" iconSize={8} formatter={(v) => <span style={{fontSize:11}}>{v}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Daily spending */}
            {daily.length > 0 && (
              <div className="card p-5">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">Daily Spending</p>
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={daily}>
                    <defs>
                      <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#f43f5e" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.03}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" vertical={false} />
                    <XAxis dataKey="date" tick={{fontSize:10}} axisLine={false} tickLine={false}
                      tickFormatter={(d) => { try { return new Date(d+'T00:00:00').getDate().toString(); } catch { return d; }}} />
                    <YAxis tickFormatter={fmtC} tick={{fontSize:10}} axisLine={false} tickLine={false} width={55} />
                    <Tooltip formatter={(v:number) => fmt(v)} contentStyle={{borderRadius:12,border:'none',fontSize:12}} />
                    <Area type="monotone" dataKey="expense" name="Expense" stroke="#f43f5e" strokeWidth={2} fill="url(#expGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Top categories table */}
            {catBreak.length > 0 && (
              <div className="card overflow-hidden">
                <div className="p-5 border-b border-slate-200 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Category Breakdown</p>
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800">
                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Category</th>
                      <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Total</th>
                      <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Txns</th>
                      <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {catBreak.map((c,i) => (
                      <tr key={c.categoryId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <CategoryIcon icon={c.categoryIcon} color={c.categoryColor ?? COLORS[i%COLORS.length]} size={12} className="h-5 w-5 shrink-0" />
                            <span className="font-medium text-slate-800 dark:text-slate-200">{c.categoryName}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-right font-semibold text-slate-900 dark:text-slate-100">{fmt(c.total)}</td>
                        <td className="px-5 py-3 text-right text-slate-500 dark:text-slate-400">{c.transactionCount}</td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                              <div className="h-1.5 rounded-full" style={{width:`${c.percentage}%`, backgroundColor: c.categoryColor ?? COLORS[i%COLORS.length]}} />
                            </div>
                            <span className="text-slate-500 dark:text-slate-400 w-10 text-right">{c.percentage.toFixed(1)}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </AppShell>
    </RequireAuth>
  );
}
