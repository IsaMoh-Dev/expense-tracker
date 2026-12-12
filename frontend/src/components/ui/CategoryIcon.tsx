import {
  ShoppingCart, Car, Home, Heart, Zap, Utensils, Plane, Coffee,
  Music, Gamepad2, BookOpen, Shirt, Smartphone, Monitor, Gift,
  TrendingUp, Building2, CreditCard, Globe, Bus, Train, Fuel,
  Wine, Cake, Wrench, Package, Scissors, DollarSign, PieChart,
  Wallet, ArrowDownCircle, ArrowUpCircle, ReceiptText, ShoppingBag,
  Dumbbell, GraduationCap, Baby, PawPrint, Stethoscope, Lightbulb,
  Tag, Briefcase,
} from 'lucide-react';
import { cn } from '@/lib/format';

/**
 * Maps stored icon strings (which may be emoji or text codes) to Lucide components.
 * Falls back to a colored dot with the first letter if unmapped.
 */
const ICON_MAP: Record<string, React.ElementType> = {
  // ── Key-based icons (used by WorkspaceBootstrapService & CategoryForm) ──
  utensils:    Utensils,
  coffee:      Coffee,
  shopping:    ShoppingCart,
  bag:         ShoppingBag,
  car:         Car,
  plane:       Plane,
  bus:         Bus,
  fuel:        Fuel,
  home:        Home,
  zap:         Zap,
  lightbulb:   Lightbulb,
  stethoscope: Stethoscope,
  dumbbell:    Dumbbell,
  music:       Music,
  gamepad:     Gamepad2,
  book:        BookOpen,
  shirt:       Shirt,
  smartphone:  Smartphone,
  monitor:     Monitor,
  gift:        Gift,
  dollar:      DollarSign,
  building:    Building2,
  creditcard:  CreditCard,
  wallet:      Wallet,
  pie:         PieChart,
  pawprint:    PawPrint,
  baby:        Baby,
  briefcase:   Briefcase,
  grad:        GraduationCap,
  receipt:     ReceiptText,
  wrench:      Wrench,
  scissors:    Scissors,
  wine:        Wine,
  cake:        Cake,
  'income-in':  ArrowDownCircle,
  'income-out': ArrowUpCircle,
  // ── Legacy emoji mappings ──
  '🍔': Utensils,  '🍕': Utensils,  '☕': Coffee,  '🍷': Wine,  '🍺': Wine,
  '🎂': Cake,     '🍽️': Utensils,
  '🚗': Car,       '✈️': Plane,     '🚌': Bus,     '🚂': Train,  '⛽': Fuel,
  '🅿️': Car,
  '🏠': Home,
  '💊': Stethoscope, '🏋️': Dumbbell,
  '🛒': ShoppingCart, '👕': Shirt,   '🛍️': ShoppingBag,
  '💡': Lightbulb, '📱': Smartphone, '💻': Monitor,
  '🎬': Gamepad2,  '🎮': Gamepad2,  '📚': BookOpen, '🎵': Music,
  '💰': DollarSign, '📊': PieChart,  '🏦': Building2, '💳': CreditCard,
  '🏧': Wallet,
  '🌍': Globe,     '💈': Scissors,  '🎁': Gift,     '🌸': Cake,
  '🐾': PawPrint,  '🧹': Wrench,    '🔧': Wrench,
  '💵': DollarSign,
  '💎': CreditCard,
  '📱e': Smartphone,
  '💼': Briefcase, '📈': PieChart,  '📺': Smartphone,
};

interface CategoryIconProps {
  icon: string | null | undefined;
  color: string | null | undefined;
  size?: number;
  className?: string;
}

export function CategoryIcon({ icon, color, size = 18, className }: CategoryIconProps) {
  const bg = (color ?? '#94a3b8') + '20';
  const fg = color ?? '#94a3b8';

  const LucideIcon = icon ? ICON_MAP[icon] : null;

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-xl',
        className,
      )}
      style={{ backgroundColor: bg, color: fg }}
    >
      {LucideIcon ? (
        <LucideIcon size={size} strokeWidth={1.75} />
      ) : (
        <Tag size={size} strokeWidth={1.75} />
      )}
    </div>
  );
}

/** Standalone icon for transaction type */
export function TransactionTypeIcon({ type, size = 16 }: { type: 'INCOME' | 'EXPENSE'; size?: number }) {
  if (type === 'INCOME') {
    return <ArrowDownCircle size={size} className="text-emerald-500" strokeWidth={1.75} />;
  }
  return <ArrowUpCircle size={size} className="text-rose-500" strokeWidth={1.75} />;
}

/** Lucide icon for account types */
export function AccountTypeIcon({ type, size = 18 }: { type: string; size?: number }) {
  const icons: Record<string, React.ElementType> = {
    BANK:        Building2,
    CASH:        DollarSign,
    CREDIT_CARD: CreditCard,
    SAVINGS:     PieChart,
    E_WALLET:    Smartphone,
  };
  const Icon = icons[type] ?? Wallet;
  return <Icon size={size} strokeWidth={1.75} />;
}
