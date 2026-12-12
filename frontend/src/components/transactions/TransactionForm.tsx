'use client';

import { useEffect, useState } from 'react';
import { categoriesApi, accountsApi } from '@/lib/api';
import type { CategoryResponse, AccountResponse, TransactionRequest, TransactionResponse } from '@/types';
import { getApiErrorMessage } from '@/lib/format';
import { Spinner } from '@/components/ui/Spinner';
import { format } from 'date-fns';

interface TransactionFormProps {
  initial?: TransactionResponse;
  onSave: (data: TransactionRequest) => Promise<void>;
  onCancel: () => void;
}

const PAYMENT_METHODS = ['Cash', 'Credit Card', 'Debit Card', 'Bank Transfer', 'Mobile Payment', 'Other'];

export function TransactionForm({ initial, onSave, onCancel }: TransactionFormProps) {
  const isEdit = !!initial;
  const [type, setType] = useState<'INCOME' | 'EXPENSE'>(initial?.type ?? 'EXPENSE');
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [date, setDate] = useState(initial?.date ?? format(new Date(), 'yyyy-MM-dd'));
  const [categoryId, setCategoryId] = useState<number | ''>(initial?.categoryId ?? '');
  const [accountId, setAccountId] = useState<number | ''>(initial?.accountId ?? '');
  const [paymentMethod, setPaymentMethod] = useState(initial?.paymentMethod ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [merchant, setMerchant] = useState(initial?.merchant ?? '');

  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [catLoading, setCatLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setCatLoading(true);
    Promise.all([categoriesApi.list(type), accountsApi.list()])
      .then(([cats, accs]) => { setCategories(cats); setAccounts(accs); })
      .finally(() => setCatLoading(false));
  }, [type]);

  // reset category when type changes (unless editing)
  useEffect(() => {
    if (!isEdit) setCategoryId('');
  }, [type, isEdit]);

  const validate = () => {
    const e: Record<string, string> = {};
    const amt = parseFloat(amount);
    if (!amount || isNaN(amt) || amt <= 0) e.amount = 'Enter a valid positive amount.';
    if (!description.trim()) e.description = 'Description is required.';
    if (!date) e.date = 'Date is required.';
    if (!categoryId) e.categoryId = 'Select a category.';
    // date not in future
    if (date && new Date(date) > new Date()) e.date = 'Date cannot be in the future.';
    return e;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setSaving(true);
    try {
      await onSave({
        type,
        amount: parseFloat(amount),
        description: description.trim(),
        date,
        categoryId: categoryId as number,
        accountId: accountId !== '' ? accountId as number : null,
        paymentMethod: paymentMethod || undefined,
        notes: notes.trim() || undefined,
        merchant: merchant.trim() || undefined,
      });
    } catch (err) {
      setErrors({ form: getApiErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-5 space-y-4">
      {errors.form && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
          {errors.form}
        </div>
      )}

      {/* Type toggle */}
      <div>
        <label className="form-label">Type</label>
        <div className="flex rounded-xl border border-slate-200 dark:border-[#30363d] overflow-hidden">
          {(['EXPENSE', 'INCOME'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`flex-1 py-2.5 text-sm font-semibold transition-all duration-150 ${
                type === t
                  ? t === 'EXPENSE'
                    ? 'bg-rose-600 text-white'
                    : 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {t === 'EXPENSE' ? '↑ Expense' : '↓ Income'}
            </button>
          ))}
        </div>
      </div>

      {/* Amount */}
      <div>
        <label className="form-label">Amount</label>
        <input
          type="number"
          min="0.01"
          step="0.01"
          className="form-input"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        {errors.amount && <p className="form-error">{errors.amount}</p>}
      </div>

      {/* Description */}
      <div>
        <label className="form-label">Description</label>
        <input
          type="text"
          className="form-input"
          placeholder="e.g. Grocery run"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        {errors.description && <p className="form-error">{errors.description}</p>}
      </div>

      {/* Date */}
      <div>
        <label className="form-label">Date</label>
        <input
          type="date"
          className="form-input"
          max={format(new Date(), 'yyyy-MM-dd')}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        {errors.date && <p className="form-error">{errors.date}</p>}
      </div>

      {/* Category */}
      <div>
        <label className="form-label">Category</label>
        {catLoading ? (
          <div className="flex items-center gap-2 py-2 text-sm text-slate-400"><Spinner size="sm" /> Loading…</div>
        ) : (
          <select
            className="form-input"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : '')}
          >
            <option value="">Select category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon ? `${c.icon} ` : ''}{c.name}
              </option>
            ))}
          </select>
        )}
        {errors.categoryId && <p className="form-error">{errors.categoryId}</p>}
      </div>

      {/* Merchant & Payment method — 2 cols */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">Merchant</label>
          <input
            type="text"
            className="form-input"
            placeholder="Optional"
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
          />
        </div>
        <div>
          <label className="form-label">Payment method</label>
          <select
            className="form-input"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
          >
            <option value="">— Optional —</option>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      </div>

      {/* Account */}
      {accounts.length > 0 && (
        <div>
          <label className="form-label">Account</label>
          <select
            className="form-input"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value ? Number(e.target.value) : '')}
          >
            <option value="">— No account —</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.icon} {a.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Notes */}
      <div>
        <label className="form-label">Notes</label>
        <textarea
          className="form-input resize-none"
          rows={2}
          placeholder="Optional notes…"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-1">
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="btn-primary flex-1">
          {saving && <Spinner size="sm" />}
          {isEdit ? 'Save changes' : 'Add transaction'}
        </button>
      </div>
    </form>
  );
}
