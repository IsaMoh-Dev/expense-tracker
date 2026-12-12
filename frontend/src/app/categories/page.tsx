'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Plus, Pencil, Trash2, Tag, TrendingUp, TrendingDown,
  ShoppingCart, Car, Home, Heart, Zap, Utensils, Plane, Coffee,
  Music, Gamepad2, BookOpen, Shirt, Smartphone, Monitor, Gift,
  DollarSign, Building2, CreditCard, Bus, Train, Fuel,
  Wine, Cake, Wrench, Package, Scissors, PieChart,
  Wallet, Dumbbell, PawPrint, Stethoscope, Lightbulb, ShoppingBag,
  GraduationCap, Baby, Briefcase, ReceiptText, ArrowDownCircle, ArrowUpCircle,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSpinner, Spinner } from '@/components/ui/Spinner';
import { categoriesApi } from '@/lib/api';
import type { CategoryRequest, CategoryResponse } from '@/types';
import { getApiErrorMessage, cn } from '@/lib/format';
import toast from 'react-hot-toast';

const PRESET_COLORS = [
  '#6366f1','#8b5cf6','#ec4899','#f43f5e','#f97316','#f59e0b',
  '#10b981','#14b8a6','#3b82f6','#0ea5e9','#64748b','#6b7280',
];

// Icon options with label + Lucide component
const ICON_OPTIONS: { key: string; label: string; Icon: React.ElementType }[] = [
  { key: 'utensils',   label: 'Food',        Icon: Utensils     },
  { key: 'coffee',     label: 'Coffee',      Icon: Coffee       },
  { key: 'shopping',   label: 'Shopping',    Icon: ShoppingCart },
  { key: 'bag',        label: 'Bag',         Icon: ShoppingBag  },
  { key: 'car',        label: 'Car',         Icon: Car          },
  { key: 'plane',      label: 'Travel',      Icon: Plane        },
  { key: 'bus',        label: 'Transit',     Icon: Bus          },
  { key: 'fuel',       label: 'Fuel',        Icon: Fuel         },
  { key: 'home',       label: 'Home',        Icon: Home         },
  { key: 'zap',        label: 'Utilities',   Icon: Zap          },
  { key: 'lightbulb',  label: 'Energy',      Icon: Lightbulb    },
  { key: 'stethoscope',label: 'Health',      Icon: Stethoscope  },
  { key: 'dumbbell',   label: 'Fitness',     Icon: Dumbbell     },
  { key: 'music',      label: 'Music',       Icon: Music        },
  { key: 'gamepad',    label: 'Gaming',      Icon: Gamepad2     },
  { key: 'book',       label: 'Education',   Icon: BookOpen     },
  { key: 'shirt',      label: 'Clothing',    Icon: Shirt        },
  { key: 'smartphone', label: 'Phone',       Icon: Smartphone   },
  { key: 'monitor',    label: 'Tech',        Icon: Monitor      },
  { key: 'gift',       label: 'Gifts',       Icon: Gift         },
  { key: 'dollar',     label: 'Finance',     Icon: DollarSign   },
  { key: 'building',   label: 'Bank',        Icon: Building2    },
  { key: 'creditcard', label: 'Card',        Icon: CreditCard   },
  { key: 'wallet',     label: 'Wallet',      Icon: Wallet       },
  { key: 'pie',        label: 'Savings',     Icon: PieChart     },
  { key: 'pawprint',   label: 'Pets',        Icon: PawPrint     },
  { key: 'baby',       label: 'Kids',        Icon: Baby         },
  { key: 'briefcase',  label: 'Work',        Icon: Briefcase    },
  { key: 'grad',       label: 'School',      Icon: GraduationCap},
  { key: 'receipt',    label: 'Bills',       Icon: ReceiptText  },
  { key: 'wrench',     label: 'Repairs',     Icon: Wrench       },
  { key: 'scissors',   label: 'Beauty',      Icon: Scissors     },
  { key: 'wine',       label: 'Drinks',      Icon: Wine         },
  { key: 'cake',       label: 'Events',      Icon: Cake         },
  { key: 'income-in',  label: 'Income',      Icon: ArrowDownCircle },
  { key: 'income-out', label: 'Payout',      Icon: ArrowUpCircle   },
];

type FormErrors = Partial<Record<keyof CategoryRequest, string>>;

function CategoryForm({ initial, type, onSave, onCancel }: {
  initial?: CategoryResponse;
  type: 'INCOME' | 'EXPENSE';
  onSave: (data: CategoryRequest) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName]             = useState(initial?.name ?? '');
  const [color, setColor]           = useState(initial?.color ?? PRESET_COLORS[0]);
  const [iconKey, setIconKey]       = useState(() => {
    // Map legacy emoji/stored key back to our key
    if (initial?.icon) {
      const match = ICON_OPTIONS.find((o) => o.key === initial.icon);
      return match ? match.key : 'utensils';
    }
    return type === 'INCOME' ? 'income-in' : 'utensils';
  });
  const [description, setDescription] = useState(initial?.description ?? '');
  const [saving, setSaving]           = useState(false);
  const [errors, setErrors]           = useState<FormErrors>({});

  const validate = () => {
    const e: FormErrors = {};
    if (!name.trim()) e.name = 'Name is required.';
    return e;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    try {
      await onSave({ name: name.trim(), type, color, icon: iconKey, description: description.trim() || undefined });
    } catch (err) {
      setErrors({ name: getApiErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-5 space-y-5">
      <div>
        <label className="form-label">Name</label>
        <input type="text" className="form-input" placeholder="e.g. Groceries" value={name}
          onChange={(e) => setName(e.target.value)} autoFocus />
        {errors.name && <p className="form-error">{errors.name}</p>}
      </div>

      {/* Icon grid */}
      <div>
        <label className="form-label">Icon</label>
        <div className="grid grid-cols-7 gap-1.5 mt-1.5">
          {ICON_OPTIONS.map(({ key, label, Icon }) => (
            <button key={key} type="button" title={label}
              onClick={() => setIconKey(key)}
              className={cn(
                'flex h-9 w-full items-center justify-center rounded-lg transition-all duration-100',
                iconKey === key
                  ? 'ring-2 ring-indigo-500 bg-indigo-50 dark:bg-indigo-900/25'
                  : 'hover:bg-slate-100 dark:hover:bg-[#21262d] text-slate-500 dark:text-slate-400',
              )}
              style={iconKey === key ? { color } : undefined}
            >
              <Icon size={16} strokeWidth={1.75} />
            </button>
          ))}
        </div>
      </div>

      {/* Color palette */}
      <div>
        <label className="form-label">Color</label>
        <div className="flex flex-wrap gap-2 mt-1.5">
          {PRESET_COLORS.map((c) => (
            <button key={c} type="button" onClick={() => setColor(c)}
              className={cn('h-7 w-7 rounded-full transition-all', color === c ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110' : 'hover:scale-110')}
              style={{ backgroundColor: c }} />
          ))}
          <div className="flex items-center gap-1.5">
            <input type="color" className="h-7 w-7 cursor-pointer rounded-full border-0 p-0"
              value={color} onChange={(e) => setColor(e.target.value)} />
            <span className="text-xs text-slate-400">Custom</span>
          </div>
        </div>
      </div>

      <div>
        <label className="form-label">Description <span className="normal-case font-normal text-slate-400">(optional)</span></label>
        <input type="text" className="form-input" placeholder="Brief description" value={description}
          onChange={(e) => setDescription(e.target.value)} />
      </div>

      <div className="flex gap-3 pt-1">
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">Cancel</button>
        <button type="submit" disabled={saving} className="btn-primary flex-1">
          {saving && <Spinner size="sm" />} {initial ? 'Save changes' : 'Create category'}
        </button>
      </div>
    </form>
  );
}

function CategoryCard({ cat, onEdit, onDelete }: { cat: CategoryResponse; onEdit: () => void; onDelete: () => void }) {
  const match = ICON_OPTIONS.find((o) => o.key === cat.icon);
  const IconComp = match?.Icon ?? Tag;
  const fg = cat.color ?? '#94a3b8';

  return (
    <div className="card-hover p-5 group">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: fg + '20', color: fg }}>
            <IconComp size={20} strokeWidth={1.75} />
          </div>
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">{cat.name}</p>
            {cat.description && (
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 line-clamp-1">{cat.description}</p>
            )}
          </div>
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button className="btn-ghost p-1.5 text-slate-400 hover:text-indigo-600" onClick={onEdit}><Pencil size={14} /></button>
          <button className="btn-ghost p-1.5 text-slate-400 hover:text-rose-600" onClick={onDelete}><Trash2 size={14} /></button>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: fg }} />
        <span className="text-xs text-slate-400 dark:text-slate-500">{fg}</span>
        {cat.expenseCount > 0 && (
          <span className="ml-auto text-xs text-slate-400 dark:text-slate-500">{cat.expenseCount} transactions</span>
        )}
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  const [expenseCategories, setExpenseCategories] = useState<CategoryResponse[]>([]);
  const [incomeCategories, setIncomeCategories]   = useState<CategoryResponse[]>([]);
  const [loading, setLoading]     = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem]   = useState<CategoryResponse | null>(null);
  const [deleteItem, setDeleteItem] = useState<CategoryResponse | null>(null);
  const [deleting, setDeleting]   = useState(false);
  const [activeTab, setActiveTab] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [exp, inc] = await Promise.all([categoriesApi.list('EXPENSE'), categoriesApi.list('INCOME')]);
      setExpenseCategories(exp);
      setIncomeCategories(inc);
    } catch { toast.error('Failed to load categories.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (data: CategoryRequest) => {
    if (editItem) {
      await categoriesApi.update(editItem.id, data);
      toast.success('Category updated!');
      setEditItem(null);
    } else {
      await categoriesApi.create({ ...data, type: activeTab });
      toast.success('Category created!');
      setModalOpen(false);
    }
    load();
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    setDeleting(true);
    try {
      await categoriesApi.remove(deleteItem.id);
      toast.success('Category deleted.');
      setDeleteItem(null);
      load();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Cannot delete — category may have linked transactions.'));
    } finally { setDeleting(false); }
  };

  const displayed = activeTab === 'EXPENSE' ? expenseCategories : incomeCategories;

  return (
    <RequireAuth>
      <AppShell title="Categories"
        actions={<button className="btn-primary" onClick={() => setModalOpen(true)}><Plus size={16} /> New Category</button>}>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-white dark:bg-[#161b22] rounded-xl border border-slate-200 dark:border-[#30363d] w-fit mb-6">
          {(['EXPENSE', 'INCOME'] as const).map((t) => (
            <button key={t} onClick={() => setActiveTab(t)}
              className={cn(
                'flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition-all',
                activeTab === t
                  ? t === 'EXPENSE' ? 'bg-rose-600 text-white shadow-sm' : 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200',
              )}>
              {t === 'EXPENSE'
                ? <TrendingUp size={14} />
                : <TrendingDown size={14} />}
              {t === 'EXPENSE' ? 'Expense' : 'Income'}
              <span className={cn('rounded-full px-1.5 py-0.5 text-xs', activeTab === t ? 'bg-white/20' : 'bg-slate-100 dark:bg-slate-800')}>
                {t === 'EXPENSE' ? expenseCategories.length : incomeCategories.length}
              </span>
            </button>
          ))}
        </div>

        {loading ? <PageSpinner /> : displayed.length === 0 ? (
          <div className="card">
            <EmptyState icon={<Tag size={22} />} title={`No ${activeTab.toLowerCase()} categories`}
              description="Create your first category to organize transactions."
              action={<button className="btn-primary" onClick={() => setModalOpen(true)}><Plus size={16} /> New Category</button>} />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayed.map((cat) => (
              <CategoryCard key={cat.id} cat={cat}
                onEdit={() => setEditItem(cat)}
                onDelete={() => setDeleteItem(cat)} />
            ))}
          </div>
        )}
      </AppShell>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)}
        title={`New ${activeTab === 'EXPENSE' ? 'Expense' : 'Income'} Category`} size="md">
        <CategoryForm type={activeTab} onSave={handleSave} onCancel={() => setModalOpen(false)} />
      </Modal>

      <Modal open={!!editItem} onClose={() => setEditItem(null)} title="Edit Category" size="md">
        {editItem && <CategoryForm initial={editItem} type={editItem.type} onSave={handleSave} onCancel={() => setEditItem(null)} />}
      </Modal>

      <ConfirmDialog open={!!deleteItem} onClose={() => setDeleteItem(null)} onConfirm={handleDelete} loading={deleting}
        title="Delete category?" message={`"${deleteItem?.name}" will be permanently removed.`} />
    </RequireAuth>
  );
}
