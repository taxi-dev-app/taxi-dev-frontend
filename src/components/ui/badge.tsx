import { cn } from '@/lib/utils';
import type { HTMLAttributes } from 'react';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'secondary';
}

const variantClasses = {
  success: 'bg-emerald-500/15 text-emerald-300',
  warning: 'bg-amber-500/15 text-amber-300',
  danger: 'bg-rose-500/15 text-rose-300',
  info: 'bg-sky-500/15 text-sky-300',
  secondary: 'bg-slate-500/15 text-slate-300',
};

export function Badge({ className, variant = 'info', ...props }: BadgeProps) {
  return <span className={cn('rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]', variantClasses[variant], className)} {...props} />;
}