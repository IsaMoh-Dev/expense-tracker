import { cn } from '@/lib/format';
import React from 'react';

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: { value: number | null; label?: string };
  color?: 'indigo' | 'emerald' | 'rose' | 'amber' | 'violet';
  className?: string;
}

const colorMap = {
  indigo: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400',
  emerald: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
  rose: 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400',
  amber: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
  violet: 'bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400',
};

export function StatCard({ title, value, subtitle, icon, trend, color = 'indigo', className }: StatCardProps) {
  const isPositive = trend && trend.value !== null && trend.value >= 0;
  return (
    <div className={cn('card p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-slate-100 truncate">{value}</p>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-500 mt-0.5">{subtitle}</p>
          )}
          {trend && trend.value !== null && (
            <div className="mt-2 flex items-center gap-1">
              <span
                className={cn(
                  'text-xs font-semibold',
                  isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400',
                )}
              >
                {isPositive ? '↑' : '↓'} {Math.abs(trend.value).toFixed(1)}%
              </span>
              {trend.label && (
                <span className="text-xs text-slate-400 dark:text-slate-500">{trend.label}</span>
              )}
            </div>
          )}
        </div>
        {icon && (
          <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', colorMap[color])}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
