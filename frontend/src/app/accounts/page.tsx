'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Wallet } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSpinner, Spinner } from '@/components/ui/Spinner';
import { AccountTypeIcon } from '@/components/ui/CategoryIcon';
import { accountsApi } from '@/lib/api';
import type { AccountRequest, AccountResponse, AccountType } from '@/types';
import { formatCurrency, getApiErrorMessage, cn } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'BANK',        label: 'Bank Account' },
  { value: 'CASH',        label: 'Cash'         },
  { value: 'CREDIT_CARD', label: 'Credit Card'  },
  { value: 'SAVINGS',     label: 'Savings'      },
  { value: 'E_WALLET',    label: 'E-Wallet'     },
];

const PRESET_COLORS = ['#6366f1','#3b82f6','#10b981','#f59e0b','#ec4899','#8b5cf6','#f97316','#14b8a6','#64748b'];

function AccountForm({ initial, onSave, onCancel }: {
  initial?: AccountResponse;
  onSave: (data: AccountRequest) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName]         = useState(initial?.name ?? '');
  const [type, setType]         = useState<AccountType>(initial?.type ?? 'BANK');
  const [balance, setBalance]   = useState(initial ? String(initial.balance) : '0');
  const [color, setColor]       = useState(initial?.color ?? PRESET_COLORS[0]);
  const [isDefault, setDefault] = useState(initial?.isDefault ?? false);
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Name is required.'); return; }
    setSaving(true);
    try {
      // icon is derived from type for consistency
      const iconKey = type.toLowerCase().replace('_', '-');
      await onSave({ name: name.trim(), type, balance: parseFloat(balance) || 0, color, icon: iconKey, isDefault });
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
        <label className="form-label">Account name</label>
        <input type="text" className="form-input" placeholder="e.g. Main Checking" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </div>

      <div>
        <label className="form-label">Type</label>
        <div className="grid grid-cols-2 gap-2">
          {ACCOUNT_TYPES.map((t) => (
            <button key={t.value} type="button"
              onClick={() => setType(t.value)}
              className={cn(
                'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all',
                type === t.value
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-[#30363d] text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600',
              )}>
              <AccountTypeIcon type={t.value} size={16} />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="form-label">Current balance</label>
        <input type="number" step="0.01" className="form-input" value={balance} onChange={(e) => setBalance(e.target.value)} />
      </div>

      <div>
        <label className="form-label">Color</label>
        <div className="flex flex-wrap gap-2">
          {PRESET_COLORS.map((c) => (
            <button key={c} type="button" onClick={() => setColor(c)}
              className={cn('h-7 w-7 rounded-full transition-all', color===c?'ring-2 ring-offset-2 ring-indigo-500 scale-110':'hover:scale-110')}
              style={{ backgroundColor: c }} />
          ))}
          <input type="color" className="h-7 w-7 cursor-pointer rounded-full border-0 p-0"
            value={color} onChange={(e) => setColor(e.target.value)} />
        </div>
      </div>

      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" checked={isDefault} onChange={(e) => setDefault(e.target.checked)} className="rounded accent-indigo-600" />
        <span className="text-sm text-slate-700 dark:text-slate-300">Set as default account</span>
      </label>

      <div className="flex gap-3 pt-1">
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">Cancel</button>
        <button type="submit" disabled={saving} className="btn-primary flex-1">
          {saving && <Spinner size="sm" />} {initial ? 'Save changes' : 'Add account'}
        </button>
      </div>
    </form>
  );
}

export default function AccountsPage() {
  const { user } = useAuth();
  const currency = user?.currency ?? 'USD';
  const fmt = (v: number) => formatCurrency(v, currency);

  const [accounts, setAccounts]     = useState<AccountResponse[]>([]);
  const [loading, setLoading]       = useState(true);
  const [modalOpen, setModalOpen]   = useState(false);
  const [editItem, setEditItem]     = useState<AccountResponse | null>(null);
  const [deleteItem, setDeleteItem] = useState<AccountResponse | null>(null);
  const [deleting, setDeleting]     = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { setAccounts(await accountsApi.list()); }
    catch { toast.error('Failed to load accounts.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (data: AccountRequest) => {
    if (editItem) {
      await accountsApi.update(editItem.id, data);
      toast.success('Account updated!');
      setEditItem(null);
    } else {
      await accountsApi.create(data);
      toast.success('Account added!');
      setModalOpen(false);
    }
    load();
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      await accountsApi.remove(deleteItem.id);
      toast.success('Account deleted.');
      setDeleteItem(null);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Cannot delete — account may have transactions.'));
    } finally { setDeleting(false); }
  };

  const totalBalance = accounts.reduce((s, a) => s + a.balance, 0);

  return (
    <RequireAuth>
      <AppShell title="Accounts"
        actions={<button className="btn-primary" onClick={() => setModalOpen(true)}><Plus size={16} /> Add Account</button>}>

        {accounts.length > 0 && (
          <div className="card p-5 mb-6 flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
              <Wallet size={22} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Balance</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{fmt(totalBalance)}</p>
            </div>
            <div className="ml-auto text-right">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Accounts</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{accounts.length}</p>
            </div>
          </div>
        )}

        {loading ? <PageSpinner /> : accounts.length === 0 ? (
          <div className="card">
            <EmptyState icon={<Wallet size={22} />} title="No accounts yet"
              description="Add your bank accounts, wallets, or cash accounts to track balances."
              action={<button className="btn-primary" onClick={() => setModalOpen(true)}><Plus size={16} /> Add Account</button>} />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {accounts.map((acc) => {
              const typeLabel = ACCOUNT_TYPES.find((t) => t.value === acc.type)?.label ?? acc.type;
              const fg = acc.color ?? '#94a3b8';
              return (
                <div key={acc.id} className="card-hover p-5 group">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl"
                        style={{ backgroundColor: fg + '20', color: fg }}>
                        <AccountTypeIcon type={acc.type} size={20} />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">{acc.name}</p>
                          {acc.isDefault && <span className="badge bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">Default</span>}
                        </div>
                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{typeLabel}</p>
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="btn-ghost p-1.5 text-slate-400 hover:text-indigo-600" onClick={() => setEditItem(acc)}><Pencil size={14} /></button>
                      <button className="btn-ghost p-1.5 text-slate-400 hover:text-rose-600" onClick={() => setDeleteItem(acc)}><Trash2 size={14} /></button>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#21262d]">
                    <p className="text-xs text-slate-400 dark:text-slate-500">Balance</p>
                    <p className={cn('text-xl font-bold mt-0.5', acc.balance >= 0 ? 'text-slate-900 dark:text-slate-100' : 'text-rose-600 dark:text-rose-400')}>
                      {fmt(acc.balance)}
                    </p>
                    {acc.transactionCount > 0 && (
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{acc.transactionCount} transactions</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AppShell>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Account" size="md">
        <AccountForm onSave={handleSave} onCancel={() => setModalOpen(false)} />
      </Modal>
      <Modal open={!!editItem} onClose={() => setEditItem(null)} title="Edit Account" size="md">
        {editItem && <AccountForm initial={editItem} onSave={handleSave} onCancel={() => setEditItem(null)} />}
      </Modal>
      <ConfirmDialog open={!!deleteItem} onClose={() => setDeleteItem(null)} onConfirm={handleDelete} loading={deleting}
        title="Delete account?" message={`"${deleteItem?.name}" will be permanently removed.`} />
    </RequireAuth>
  );
}
