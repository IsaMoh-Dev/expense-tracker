'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Plus, Search, Filter, Download, Pencil, Trash2,
  ArrowLeftRight, ChevronLeft, ChevronRight, TrendingDown, TrendingUp,
} from 'lucide-react';
import { CategoryIcon, TransactionTypeIcon } from '@/components/ui/CategoryIcon';
import { AppShell } from '@/components/layout/AppShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSpinner } from '@/components/ui/Spinner';
import { categoriesApi, transactionsApi } from '@/lib/api';
import type { CategoryResponse, PagedTransactionResponse, TransactionFilters, TransactionRequest, TransactionResponse } from '@/types';
import { formatCurrency, getApiErrorMessage } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { format, subMonths } from 'date-fns';

export default function TransactionsPage() {
  const { user } = useAuth();
  const currency = user?.currency ?? 'USD';
  const fmt = (v: number) => formatCurrency(v, currency);

  const [result, setResult] = useState<PagedTransactionResponse | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editItem, setEditItem] = useState<TransactionResponse | null>(null);
  const [deleteItem, setDeleteItem] = useState<TransactionResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Filters
  const [keyword, setKeyword] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const buildFilters = useCallback((): TransactionFilters => ({
    keyword: keyword || undefined,
    type: filterType as 'INCOME' | 'EXPENSE' | undefined || undefined,
    categoryId: filterCat ? Number(filterCat) : undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    sortBy: 'date',
    sortDir: 'desc',
    page,
    size: 15,
  }), [keyword, filterType, filterCat, startDate, endDate, page]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [txRes, cats] = await Promise.all([
        transactionsApi.list(buildFilters()),
        categories.length === 0 ? categoriesApi.list() : Promise.resolve(null),
      ]);
      setResult(txRes);
      if (cats) setCategories(cats);
    } catch {
      toast.error('Failed to load transactions.');
    } finally {
      setLoading(false);
    }
  }, [buildFilters, categories.length]);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async (data: TransactionRequest) => {
    await transactionsApi.create(data);
    toast.success('Transaction added!');
    setAddOpen(false);
    setPage(0);
    load();
  };

  const handleEdit = async (data: TransactionRequest) => {
    await transactionsApi.update(editItem!.id, data);
    toast.success('Transaction updated!');
    setEditItem(null);
    load();
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      await transactionsApi.remove(deleteItem.id);
      toast.success('Transaction deleted.');
      setDeleteItem(null);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async () => {
    try {
      await transactionsApi.exportCsv(buildFilters());
      toast.success('Export downloaded!');
    } catch {
      toast.error('Export failed.');
    }
  };

  const transactions = result?.items ?? [];
  const totalPages = result?.totalPages ?? 0;

  const resetFilters = () => {
    setKeyword(''); setFilterType(''); setFilterCat('');
    setStartDate(''); setEndDate(''); setPage(0);
  };

  const hasFilters = keyword || filterType || filterCat || startDate || endDate;

  return (
    <RequireAuth>
      <AppShell
        title="Transactions"
        actions={
          <button className="btn-primary" onClick={() => setAddOpen(true)}>
            <Plus size={16} /> Add
          </button>
        }
      >
        {/* Summary row */}
        {result && (
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="card p-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
                <TrendingDown size={18} strokeWidth={2} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Income</p>
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{fmt(result.totalIncome)}</p>
              </div>
            </div>
            <div className="card p-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400">
                <TrendingUp size={18} strokeWidth={2} />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Expenses</p>
                <p className="text-lg font-bold text-rose-600 dark:text-rose-400">{fmt(result.totalExpense)}</p>
              </div>
            </div>
          </div>
        )}

        {/* Toolbar */}
        <div className="card p-4 mb-4 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              className="form-input pl-9"
              placeholder="Search transactions…"
              value={keyword}
              onChange={(e) => { setKeyword(e.target.value); setPage(0); }}
            />
          </div>
          <select
            className="form-input w-36"
            value={filterType}
            onChange={(e) => { setFilterType(e.target.value); setPage(0); }}
          >
            <option value="">All types</option>
            <option value="INCOME">Income</option>
            <option value="EXPENSE">Expense</option>
          </select>
          <button
            className={`btn-secondary gap-1.5 ${filtersOpen ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300' : ''}`}
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <Filter size={15} /> Filters {hasFilters ? '•' : ''}
          </button>
          <button className="btn-secondary gap-1.5" onClick={handleExport}>
            <Download size={15} /> Export
          </button>
        </div>

        {/* Expanded filters */}
        {filtersOpen && (
          <div className="card p-4 mb-4 flex flex-wrap gap-3 items-end">
            <div className="min-w-40">
              <label className="form-label">Category</label>
              <select
                className="form-input"
                value={filterCat}
                onChange={(e) => { setFilterCat(e.target.value); setPage(0); }}
              >
                <option value="">All categories</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="min-w-36">
              <label className="form-label">From date</label>
              <input type="date" className="form-input" value={startDate}
                onChange={(e) => { setStartDate(e.target.value); setPage(0); }} />
            </div>
            <div className="min-w-36">
              <label className="form-label">To date</label>
              <input type="date" className="form-input" value={endDate}
                onChange={(e) => { setEndDate(e.target.value); setPage(0); }} />
            </div>
            <div className="flex gap-2">
              <button className="btn-secondary text-xs" onClick={() => { setStartDate(format(subMonths(new Date(), 1), 'yyyy-MM-dd')); setEndDate(format(new Date(), 'yyyy-MM-dd')); setPage(0); }}>
                Last month
              </button>
              {hasFilters && (
                <button className="btn-secondary text-xs text-rose-500" onClick={resetFilters}>
                  Clear
                </button>
              )}
            </div>
          </div>
        )}

        {/* Table */}
        <div className="card overflow-hidden">
          {loading ? (
            <PageSpinner />
          ) : transactions.length === 0 ? (
            <EmptyState
              icon={<ArrowLeftRight size={22} />}
              title="No transactions found"
              description={hasFilters ? 'Try adjusting your filters.' : 'Add your first transaction to get started.'}
              action={
                !hasFilters ? (
                  <button className="btn-primary" onClick={() => setAddOpen(true)}>
                    <Plus size={16} /> Add Transaction
                  </button>
                ) : (
                  <button className="btn-secondary" onClick={resetFilters}>Clear filters</button>
                )
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800">
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Transaction</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Category</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">Date</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Amount</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <CategoryIcon icon={tx.categoryIcon} color={tx.categoryColor} size={16} className="h-9 w-9" />
                            <div>
                              <p className="font-medium text-slate-800 dark:text-slate-200">{tx.description}</p>
                              {tx.merchant && (
                                <p className="text-xs text-slate-400">{tx.merchant}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="inline-block h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: tx.categoryColor ?? '#94a3b8' }}
                            />
                            <span className="text-slate-600 dark:text-slate-400">{tx.categoryName}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{tx.date}</td>
                        <td className={`px-4 py-3 text-right font-bold ${
                          tx.type === 'INCOME'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}>
                          <div className="flex items-center justify-end gap-1">
                            <TransactionTypeIcon type={tx.type} size={13} />
                            {fmt(tx.amount)}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              className="btn-ghost p-1.5 text-slate-400 hover:text-indigo-600"
                              onClick={() => setEditItem(tx)}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              className="btn-ghost p-1.5 text-slate-400 hover:text-rose-600"
                              onClick={() => setDeleteItem(tx)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500">
                    Page {page + 1} of {totalPages} · {result?.totalElements ?? 0} records
                  </p>
                  <div className="flex gap-1">
                    <button
                      className="btn-ghost p-1.5"
                      disabled={page === 0}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      className="btn-ghost p-1.5"
                      disabled={page >= totalPages - 1}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </AppShell>

      {/* Add Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Transaction" size="md">
        <TransactionForm onSave={handleAdd} onCancel={() => setAddOpen(false)} />
      </Modal>

      {/* Edit Modal */}
      <Modal open={!!editItem} onClose={() => setEditItem(null)} title="Edit Transaction" size="md">
        {editItem && (
          <TransactionForm
            initial={editItem}
            onSave={handleEdit}
            onCancel={() => setEditItem(null)}
          />
        )}
      </Modal>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={!!deleteItem}
        onClose={() => setDeleteItem(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete transaction?"
        message={`"${deleteItem?.description}" will be permanently removed.`}
      />
    </RequireAuth>
  );
}
