'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Plus, Pencil, Trash2, Repeat, Play, Power, PowerOff,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSpinner, Spinner } from '@/components/ui/Spinner';
import { CategoryIcon, TransactionTypeIcon } from '@/components/ui/CategoryIcon';
import { recurringApi, categoriesApi, accountsApi } from '@/lib/api';
import type {
  RecurringRequest, RecurringResponse,
  CategoryResponse, AccountResponse,
  TransactionType, RecurrenceFrequency,
} from '@/types';
import { formatCurrency, getApiErrorMessage } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

// ─── helpers ────────────────────────────────────────────────────────────────

const FREQUENCIES: { value: RecurrenceFrequency; label: string }[] = [
  { value: 'DAILY',   label: 'Daily'   },
  { value: 'WEEKLY',  label: 'Weekly'  },
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'YEARLY',  label: 'Yearly'  },
];

function FrequencyBadge({ freq }: { freq: RecurrenceFrequency }) {
  const colors: Record<RecurrenceFrequency, string> = {
    DAILY:   'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
    WEEKLY:  'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    MONTHLY: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
    YEARLY:  'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${colors[freq]}`}>
      {freq.charAt(0) + freq.slice(1).toLowerCase()}
    </span>
  );
}

// ─── Form ────────────────────────────────────────────────────────────────────

function RecurringForm({
  initial, categories, accounts, onSave, onCancel,
}: {
  initial?: RecurringResponse;
  categories: CategoryResponse[];
  accounts: AccountResponse[];
  onSave: (data: RecurringRequest) => Promise<void>;
  onCancel: () => void;
}) {
  const today = format(new Date(), 'yyyy-MM-dd');

  const [type, setType]           = useState<TransactionType>(initial?.type ?? 'EXPENSE');
  const [amount, setAmount]       = useState(initial ? String(initial.amount) : '');
  const [description, setDesc]    = useState(initial?.description ?? '');
  const [merchant, setMerchant]   = useState(initial?.merchant ?? '');
  const [frequency, setFrequency] = useState<RecurrenceFrequency>(initial?.frequency ?? 'MONTHLY');
  const [nextRunDate, setNextRun] = useState(initial?.nextRunDate ?? today);
  const [categoryId, setCatId]    = useState<number | ''>(initial?.categoryId ?? '');
  const [accountId, setAccId]     = useState<number | ''>(initial?.accountId ?? '');
  const [notes, setNotes]         = useState(initial?.notes ?? '');
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');

  const filteredCats = categories.filter((c) => c.type === type);

  // Reset category when type changes
  const handleTypeChange = (t: TransactionType) => {
    setType(t);
    setCatId('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!amount || isNaN(amt) || amt <= 0) { setError('Enter a valid amount.'); return; }
    if (!description.trim()) { setError('Description is required.'); return; }
    if (!categoryId) { setError('Select a category.'); return; }
    if (!nextRunDate) { setError('Select a next run date.'); return; }

    setError('');
    setSaving(true);
    try {
      await onSave({
        type,
        amount: amt,
        description: description.trim(),
        merchant:    merchant.trim() || undefined,
        frequency,
        nextRunDate,
        categoryId:  categoryId as number,
        accountId:   accountId !== '' ? (accountId as number) : null,
        notes:       notes.trim() || undefined,
        active:      initial?.active ?? true,
      });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-5 space-y-4">
      {error && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
          {error}
        </div>
      )}

      {/* Type toggle */}
      <div>
        <label className="form-label">Type</label>
        <div className="flex gap-2 mt-1.5">
          {(['EXPENSE', 'INCOME'] as TransactionType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => handleTypeChange(t)}
              className={`flex-1 rounded-xl py-2.5 text-sm font-medium transition-all ${
                type === t
                  ? t === 'EXPENSE'
                    ? 'bg-rose-500 text-white shadow-sm'
                    : 'bg-emerald-500 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {t.charAt(0) + t.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Amount */}
      <div>
        <label className="form-label">Amount</label>
        <input
          type="number" min="0.01" step="0.01" className="form-input"
          placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)}
        />
      </div>

      {/* Description */}
      <div>
        <label className="form-label">Description</label>
        <input
          type="text" className="form-input" placeholder="e.g. Netflix subscription"
          value={description} onChange={(e) => setDesc(e.target.value)}
        />
      </div>

      {/* Category */}
      <div>
        <label className="form-label">Category</label>
        <select className="form-input" value={categoryId} onChange={(e) => setCatId(e.target.value ? Number(e.target.value) : '')}>
          <option value="">Select category</option>
          {filteredCats.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Frequency + Next run */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">Frequency</label>
          <select className="form-input" value={frequency} onChange={(e) => setFrequency(e.target.value as RecurrenceFrequency)}>
            {FREQUENCIES.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label">Next run date</label>
          <input
            type="date" className="form-input" value={nextRunDate}
            onChange={(e) => setNextRun(e.target.value)}
          />
        </div>
      </div>

      {/* Merchant (optional) */}
      <div>
        <label className="form-label">
          Merchant <span className="normal-case font-normal text-slate-400">(optional)</span>
        </label>
        <input
          type="text" className="form-input" placeholder="e.g. Netflix"
          value={merchant} onChange={(e) => setMerchant(e.target.value)}
        />
      </div>

      {/* Account (optional) */}
      <div>
        <label className="form-label">
          Account <span className="normal-case font-normal text-slate-400">(optional)</span>
        </label>
        <select className="form-input" value={accountId} onChange={(e) => setAccId(e.target.value ? Number(e.target.value) : '')}>
          <option value="">No specific account</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </div>

      {/* Notes (optional) */}
      <div>
        <label className="form-label">
          Notes <span className="normal-case font-normal text-slate-400">(optional)</span>
        </label>
        <textarea
          className="form-input resize-none" rows={2} placeholder="Any extra notes..."
          value={notes} onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <div className="flex gap-3 pt-1">
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">Cancel</button>
        <button type="submit" disabled={saving} className="btn-primary flex-1">
          {saving && <Spinner size="sm" />} {initial ? 'Save changes' : 'Create rule'}
        </button>
      </div>
    </form>
  );
}

// ─── Card ────────────────────────────────────────────────────────────────────

function RecurringCard({
  rule, currency, onEdit, onDelete, onToggle, onRunNow, actionLoading,
}: {
  rule: RecurringResponse;
  currency: string;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
  onRunNow: () => void;
  actionLoading: boolean;
}) {
  const fmt = (v: number) => formatCurrency(v, currency);
  const isExpense = rule.type === 'EXPENSE';

  return (
    <div className={`card p-5 group transition-opacity ${!rule.active ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-3">
        {/* Category icon */}
        <CategoryIcon
          icon={rule.categoryIcon}
          color={rule.categoryColor}
          size={18}
          className="h-11 w-11 shrink-0 mt-0.5"
        />

        {/* Main content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">{rule.description}</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                {rule.categoryName}
                {rule.accountName ? ` · ${rule.accountName}` : ''}
                {rule.merchant ? ` · ${rule.merchant}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <TransactionTypeIcon type={rule.type} size={14} />
              <span className={`text-sm font-bold ${isExpense ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                {fmt(rule.amount)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-3">
            <FrequencyBadge freq={rule.frequency} />
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Next: <strong className="text-slate-700 dark:text-slate-300">{rule.nextRunDate}</strong>
            </span>
            {rule.lastRunDate && (
              <span className="text-xs text-slate-400 dark:text-slate-500">
                Last: {rule.lastRunDate}
              </span>
            )}
            {!rule.active && (
              <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                Paused
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
        <button
          className="btn-ghost flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400"
          onClick={onEdit}
        >
          <Pencil size={13} /> Edit
        </button>
        <button
          className="btn-ghost flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-500 hover:text-amber-600 dark:hover:text-amber-400"
          onClick={onToggle}
          disabled={actionLoading}
        >
          {rule.active ? <PowerOff size={13} /> : <Power size={13} />}
          {rule.active ? 'Pause' : 'Resume'}
        </button>
        <button
          className="btn-ghost flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400"
          onClick={onRunNow}
          disabled={actionLoading}
        >
          <Play size={13} /> Run now
        </button>
        <button
          className="btn-ghost ml-auto flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-500 hover:text-rose-600 dark:hover:text-rose-400"
          onClick={onDelete}
        >
          <Trash2 size={13} /> Delete
        </button>
      </div>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function RecurringPage() {
  const { user } = useAuth();
  const currency = user?.currency ?? 'USD';

  const [rules, setRules]           = useState<RecurringResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [accounts, setAccounts]     = useState<AccountResponse[]>([]);
  const [loading, setLoading]       = useState(true);
  const [modalOpen, setModalOpen]   = useState(false);
  const [editItem, setEditItem]     = useState<RecurringResponse | null>(null);
  const [deleteItem, setDeleteItem] = useState<RecurringResponse | null>(null);
  const [deleting, setDeleting]     = useState(false);
  const [actionId, setActionId]     = useState<number | null>(null);
  const [filterType, setFilterType] = useState<'ALL' | 'EXPENSE' | 'INCOME'>('ALL');
  const [filterActive, setFilterActive] = useState<'ALL' | 'ACTIVE' | 'PAUSED'>('ALL');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rList, allCats, accs] = await Promise.all([
        recurringApi.list(),
        Promise.all([categoriesApi.list('EXPENSE'), categoriesApi.list('INCOME')]).then(([e, i]) => [...e, ...i]),
        accountsApi.list(),
      ]);
      setRules(rList);
      setCategories(allCats);
      setAccounts(accs);
    } catch {
      toast.error('Failed to load recurring rules.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (data: RecurringRequest) => {
    if (editItem) {
      await recurringApi.update(editItem.id, data);
      toast.success('Rule updated!');
      setEditItem(null);
    } else {
      await recurringApi.create(data);
      toast.success('Recurring rule created!');
      setModalOpen(false);
    }
    load();
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      await recurringApi.remove(deleteItem.id);
      toast.success('Rule deleted.');
      setDeleteItem(null);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleToggle = async (rule: RecurringResponse) => {
    setActionId(rule.id);
    try {
      await recurringApi.toggle(rule.id);
      toast.success(rule.active ? 'Rule paused.' : 'Rule resumed.');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setActionId(null);
    }
  };

  const handleRunNow = async (rule: RecurringResponse) => {
    setActionId(rule.id);
    try {
      await recurringApi.runNow(rule.id);
      toast.success('Transaction posted successfully!');
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setActionId(null);
    }
  };

  // ── derived ──
  const filtered = rules.filter((r) => {
    if (filterType !== 'ALL' && r.type !== filterType) return false;
    if (filterActive === 'ACTIVE'  && !r.active) return false;
    if (filterActive === 'PAUSED'  &&  r.active) return false;
    return true;
  });

  const totalMonthlyExpense = rules
    .filter((r) => r.active && r.type === 'EXPENSE')
    .reduce((s, r) => {
      const mult = r.frequency === 'DAILY' ? 30 : r.frequency === 'WEEKLY' ? 4.33 : r.frequency === 'YEARLY' ? 1 / 12 : 1;
      return s + r.amount * mult;
    }, 0);

  const totalMonthlyIncome = rules
    .filter((r) => r.active && r.type === 'INCOME')
    .reduce((s, r) => {
      const mult = r.frequency === 'DAILY' ? 30 : r.frequency === 'WEEKLY' ? 4.33 : r.frequency === 'YEARLY' ? 1 / 12 : 1;
      return s + r.amount * mult;
    }, 0);

  const fmt = (v: number) => formatCurrency(v, currency);
  const activeCount = rules.filter((r) => r.active).length;

  return (
    <RequireAuth>
      <AppShell
        title="Recurring"
        actions={
          <button className="btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> New Rule
          </button>
        }
      >
        {/* Summary cards */}
        {rules.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="card p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total rules</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{rules.length}</p>
              <p className="text-xs text-slate-400 mt-0.5">{activeCount} active</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Monthly expenses</p>
              <p className="text-xl font-bold text-rose-600 dark:text-rose-400 mt-1">{fmt(totalMonthlyExpense)}</p>
              <p className="text-xs text-slate-400 mt-0.5">estimated</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Monthly income</p>
              <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{fmt(totalMonthlyIncome)}</p>
              <p className="text-xs text-slate-400 mt-0.5">estimated</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Monthly net</p>
              <p className={`text-xl font-bold mt-1 ${totalMonthlyIncome - totalMonthlyExpense >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                {fmt(totalMonthlyIncome - totalMonthlyExpense)}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">estimated</p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 mb-5">
          {/* Type filter */}
          <div className="flex rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            {(['ALL', 'EXPENSE', 'INCOME'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                  filterType === t
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {t === 'ALL' ? 'All types' : t.charAt(0) + t.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          {/* Active filter */}
          <div className="flex rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            {(['ALL', 'ACTIVE', 'PAUSED'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setFilterActive(s)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                  filterActive === s
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {s === 'ALL' ? 'All status' : s.charAt(0) + s.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <span className="ml-auto text-xs text-slate-400 dark:text-slate-500">
            {filtered.length} rule{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Content */}
        {loading ? (
          <PageSpinner />
        ) : rules.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={<Repeat size={24} />}
              title="No recurring rules yet"
              description="Set up recurring transactions to automate regular income and expenses — subscriptions, rent, salary, and more."
              action={
                <button className="btn-primary" onClick={() => setModalOpen(true)}>
                  <Plus size={16} /> New Rule
                </button>
              }
            />
          </div>
        ) : filtered.length === 0 ? (
          <div className="card">
            <EmptyState title="No matches" description="Try adjusting the filters above." />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map((rule) => (
              <RecurringCard
                key={rule.id}
                rule={rule}
                currency={currency}
                onEdit={() => setEditItem(rule)}
                onDelete={() => setDeleteItem(rule)}
                onToggle={() => handleToggle(rule)}
                onRunNow={() => handleRunNow(rule)}
                actionLoading={actionId === rule.id}
              />
            ))}
          </div>
        )}
      </AppShell>

      {/* Create modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Recurring Rule" size="sm">
        <RecurringForm
          categories={categories}
          accounts={accounts}
          onSave={handleSave}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>

      {/* Edit modal */}
      <Modal open={!!editItem} onClose={() => setEditItem(null)} title="Edit Recurring Rule" size="sm">
        {editItem && (
          <RecurringForm
            initial={editItem}
            categories={categories}
            accounts={accounts}
            onSave={handleSave}
            onCancel={() => setEditItem(null)}
          />
        )}
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteItem}
        onClose={() => setDeleteItem(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete recurring rule?"
        message={`"${deleteItem?.description}" will be permanently removed. Past transactions it generated will not be affected.`}
      />
    </RequireAuth>
  );
}
