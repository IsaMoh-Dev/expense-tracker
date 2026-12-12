'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, PieChart, ChevronLeft, ChevronRight } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSpinner, Spinner } from '@/components/ui/Spinner';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { budgetsApi, categoriesApi } from '@/lib/api';
import type { BudgetRequest, BudgetResponse, CategoryResponse } from '@/types';
import { formatCurrency, getApiErrorMessage } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { startOfMonth, addMonths, subMonths } from 'date-fns';

function BudgetProgressBar({ pct, status }: { pct: number; status: string }) {
  const clamped = Math.min(pct, 100);
  const color =
    status === 'EXCEEDED' ? 'bg-rose-500' :
    status === 'WARNING'  ? 'bg-amber-500' :
    'bg-emerald-500';
  return (
    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
      <div className={`h-2 rounded-full transition-all duration-500 ${color}`} style={{ width: `${clamped}%` }} />
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'EXCEEDED') return <span className="badge-exceeded">Exceeded</span>;
  if (status === 'WARNING')  return <span className="badge-warning">Warning</span>;
  return <span className="badge-on-track">On track</span>;
}

function BudgetForm({ initial, categories, month, year, onSave, onCancel }: {
  initial?: BudgetResponse; categories: CategoryResponse[]; month: number; year: number;
  onSave: (data: BudgetRequest) => Promise<void>; onCancel: () => void;
}) {
  const [categoryId, setCategoryId] = useState<number | ''>(initial?.categoryId ?? '');
  const [amountLimit, setAmountLimit] = useState(initial ? String(initial.amountLimit) : '');
  const [alertPct, setAlertPct] = useState(String(initial?.alertThresholdPct ?? 80));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) { setError('Select a category.'); return; }
    const limit = parseFloat(amountLimit);
    if (!amountLimit || isNaN(limit) || limit <= 0) { setError('Enter a valid budget limit.'); return; }
    setError('');
    setSaving(true);
    try {
      await onSave({ categoryId: categoryId as number, amountLimit: limit, month, year, alertThresholdPct: parseInt(alertPct) || 80 });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-5 space-y-4">
      {error && <div className="rounded-xl bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">{error}</div>}
      <div>
        <label className="form-label">Category</label>
        <select className="form-input" value={categoryId} onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : '')} disabled={!!initial}>
          <option value="">Select expense category</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.icon ? `${c.icon} ` : ''}{c.name}</option>)}
        </select>
      </div>
      <div>
        <label className="form-label">Monthly limit</label>
        <input type="number" min="0.01" step="0.01" className="form-input" placeholder="0.00" value={amountLimit} onChange={(e) => setAmountLimit(e.target.value)} />
      </div>
      <div>
        <label className="form-label">Alert threshold (%)</label>
        <input type="number" min="1" max="100" className="form-input" value={alertPct} onChange={(e) => setAlertPct(e.target.value)} />
        <p className="text-xs text-slate-400 mt-1">Warning shown when spending reaches this % of the limit.</p>
      </div>
      <div className="flex gap-3 pt-1">
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">Cancel</button>
        <button type="submit" disabled={saving} className="btn-primary flex-1">
          {saving && <Spinner size="sm" />} {initial ? 'Save changes' : 'Create budget'}
        </button>
      </div>
    </form>
  );
}

export default function BudgetsPage() {
  const { user } = useAuth();
  const currency = user?.currency ?? 'USD';
  const fmt = (v: number) => formatCurrency(v, currency);

  const [period, setPeriod] = useState(() => startOfMonth(new Date()));
  const month = period.getMonth() + 1;
  const year = period.getFullYear();

  const [budgets, setBudgets] = useState<BudgetResponse[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<BudgetResponse | null>(null);
  const [deleteItem, setDeleteItem] = useState<BudgetResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [bList, cats] = await Promise.all([budgetsApi.list(month, year), categoriesApi.list('EXPENSE')]);
      setBudgets(bList);
      setExpenseCategories(cats);
    } catch {
      toast.error('Failed to load budgets.');
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (data: BudgetRequest) => {
    if (editItem) {
      await budgetsApi.update(editItem.id, data);
      toast.success('Budget updated!');
      setEditItem(null);
    } else {
      await budgetsApi.create(data);
      toast.success('Budget created!');
      setModalOpen(false);
    }
    load();
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      await budgetsApi.remove(deleteItem.id);
      toast.success('Budget deleted.');
      setDeleteItem(null);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const totalBudgeted = budgets.reduce((s, b) => s + b.amountLimit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spentAmount, 0);
  const exceeded = budgets.filter((b) => b.status === 'EXCEEDED').length;

  return (
    <RequireAuth>
      <AppShell
        title="Budgets"
        actions={<button className="btn-primary" onClick={() => setModalOpen(true)}><Plus size={16} /> New Budget</button>}
      >
        {/* Period navigation */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button className="btn-ghost p-2" onClick={() => setPeriod((p) => subMonths(p, 1))}><ChevronLeft size={18} /></button>
            <span className="font-semibold text-slate-900 dark:text-slate-100 text-lg min-w-36 text-center">
              {period.toLocaleString('default', { month: 'long', year: 'numeric' })}
            </span>
            <button className="btn-ghost p-2" onClick={() => setPeriod((p) => addMonths(p, 1))}><ChevronRight size={18} /></button>
          </div>
        </div>

        {/* Summary */}
        {budgets.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="card p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Budgeted</p>
              <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">{fmt(totalBudgeted)}</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Spent</p>
              <p className="text-xl font-bold text-rose-600 dark:text-rose-400 mt-1">{fmt(totalSpent)}</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Remaining</p>
              <p className={`text-xl font-bold mt-1 ${totalBudgeted - totalSpent < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {fmt(Math.max(0, totalBudgeted - totalSpent))}
              </p>
            </div>
          </div>
        )}

        {exceeded > 0 && (
          <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-400 flex items-center gap-2">
            ⚠️ {exceeded} budget{exceeded > 1 ? 's have' : ' has'} been exceeded this month.
          </div>
        )}

        {loading ? (
          <PageSpinner />
        ) : budgets.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={<PieChart size={22} />}
              title="No budgets for this month"
              description="Set spending limits by category to track your budgets."
              action={<button className="btn-primary" onClick={() => setModalOpen(true)}><Plus size={16} /> New Budget</button>}
            />
          </div>
        ) : (
          <div className="space-y-3">
            {budgets.map((b) => (
              <div key={b.id} className="card p-5 group">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <CategoryIcon
                      icon={b.categoryIcon}
                      color={b.categoryColor}
                      size={18}
                      className="h-10 w-10 shrink-0"
                    />
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">{b.categoryName}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <StatusBadge status={b.status} />
                        <span className="text-xs text-slate-400">{b.percentageUsed.toFixed(0)}% used</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="btn-ghost p-1.5 text-slate-400 hover:text-indigo-600" onClick={() => setEditItem(b)}><Pencil size={14} /></button>
                      <button className="btn-ghost p-1.5 text-slate-400 hover:text-rose-600" onClick={() => setDeleteItem(b)}><Trash2 size={14} /></button>
                    </div>
                  </div>
                </div>
                <BudgetProgressBar pct={b.percentageUsed} status={b.status} />
                <div className="flex justify-between mt-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>Spent: <strong className="text-slate-700 dark:text-slate-300">{fmt(b.spentAmount)}</strong></span>
                  <span>Remaining: <strong className={b.remainingAmount < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>{fmt(Math.max(0, b.remainingAmount))}</strong></span>
                  <span>Limit: <strong className="text-slate-700 dark:text-slate-300">{fmt(b.amountLimit)}</strong></span>
                </div>
              </div>
            ))}
          </div>
        )}
      </AppShell>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Budget" size="sm">
        <BudgetForm categories={expenseCategories} month={month} year={year} onSave={handleSave} onCancel={() => setModalOpen(false)} />
      </Modal>

      <Modal open={!!editItem} onClose={() => setEditItem(null)} title="Edit Budget" size="sm">
        {editItem && <BudgetForm initial={editItem} categories={expenseCategories} month={month} year={year} onSave={handleSave} onCancel={() => setEditItem(null)} />}
      </Modal>

      <ConfirmDialog open={!!deleteItem} onClose={() => setDeleteItem(null)} onConfirm={handleDelete} loading={deleting}
        title="Delete budget?" message={`Budget for "${deleteItem?.categoryName}" will be removed.`} />
    </RequireAuth>
  );
}
