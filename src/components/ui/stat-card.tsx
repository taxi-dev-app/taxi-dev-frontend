import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Gradient presets ──────────────────────────────────────────────────────────
// Full class strings are written out as literals so Tailwind's JIT can detect them.

export type StatGradient =
  | 'blue'
  | 'purple'
  | 'green'
  | 'orange'
  | 'red'
  | 'cyan'
  | 'amber'
  | 'pink'
  | 'indigo'
  | 'teal';

const GRADIENTS: Record<StatGradient, string> = {
  blue: 'from-sky-400 via-blue-500 to-blue-600 shadow-blue-500/30',
  purple: 'from-violet-500 via-purple-500 to-fuchsia-600 shadow-purple-500/30',
  green: 'from-emerald-400 via-emerald-500 to-green-600 shadow-emerald-500/30',
  orange: 'from-orange-400 via-rose-500 to-red-600 shadow-rose-500/30',
  red: 'from-rose-500 via-red-500 to-red-600 shadow-red-500/30',
  cyan: 'from-cyan-400 via-teal-500 to-emerald-500 shadow-cyan-500/30',
  amber: 'from-amber-400 via-orange-500 to-orange-600 shadow-amber-500/30',
  pink: 'from-pink-400 via-fuchsia-500 to-purple-600 shadow-pink-500/30',
  indigo: 'from-indigo-400 via-indigo-500 to-violet-600 shadow-indigo-500/30',
  teal: 'from-teal-400 via-teal-500 to-cyan-600 shadow-teal-500/30',
};

const DEV_GLOWS: Record<StatGradient, { bg: string; border: string; icon: string; glow: string }> = {
  blue: { bg: 'rgba(59,130,246,0.08)', border: 'rgba(59,130,246,0.2)', icon: 'text-blue-400', glow: 'rgba(59,130,246,0.15)' },
  purple: { bg: 'rgba(139,92,246,0.08)', border: 'rgba(139,92,246,0.2)', icon: 'text-violet-400', glow: 'rgba(139,92,246,0.15)' },
  green: { bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.2)', icon: 'text-emerald-400', glow: 'rgba(16,185,129,0.15)' },
  orange: { bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)', icon: 'text-amber-400', glow: 'rgba(245,158,11,0.15)' },
  red: { bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.2)', icon: 'text-rose-400', glow: 'rgba(239,68,68,0.15)' },
  cyan: { bg: 'rgba(6,182,212,0.08)', border: 'rgba(6,182,212,0.2)', icon: 'text-cyan-400', glow: 'rgba(6,182,212,0.15)' },
  amber: { bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)', icon: 'text-amber-400', glow: 'rgba(245,158,11,0.15)' },
  pink: { bg: 'rgba(236,72,153,0.08)', border: 'rgba(236,72,153,0.2)', icon: 'text-pink-400', glow: 'rgba(236,72,153,0.15)' },
  indigo: { bg: 'rgba(99,102,241,0.08)', border: 'rgba(99,102,241,0.2)', icon: 'text-indigo-400', glow: 'rgba(99,102,241,0.15)' },
  teal: { bg: 'rgba(20,184,166,0.08)', border: 'rgba(20,184,166,0.2)', icon: 'text-teal-400', glow: 'rgba(20,184,166,0.15)' },
};

// Cycle order used when a page just wants the cards coloured automatically.
export const STAT_GRADIENT_CYCLE: StatGradient[] = ['blue', 'purple', 'green', 'orange'];

export interface StatCardProps {
  /** Small caption shown above the value. */
  label: string;
  /** The primary metric. */
  value: React.ReactNode;
  /** Optional trend pill text, e.g. "+12%" or "Live". */
  trend?: React.ReactNode;
  /** Lucide icon rendered inside the frosted glass box. */
  icon: LucideIcon;
  /** Gradient preset. Defaults to "blue". */
  gradient?: StatGradient;
  /** Optional secondary line shown under the value. */
  sub?: React.ReactNode;
  className?: string;
  onClick?: () => void;
  /** Whether to render a shorter, compact version. */
  compact?: boolean;
  /** Style variant to use. 'admin' (solid gradient) or 'developer' (premium dark border + corner glow). */
  variant?: 'admin' | 'developer';
}

/**
 * Gradient KPI / statistic card used across all admin pages.
 *
 * ```tsx
 * <StatCard label="Total Revenue" value="$2,955.02" trend="+889.8%" icon={Wallet} gradient="blue" />
 * ```
 */
export function StatCard({
  label,
  value,
  trend,
  icon: Icon,
  gradient = 'blue',
  sub,
  className,
  onClick,
  compact = false,
  variant = 'admin',
}: StatCardProps) {
  if (variant === 'developer') {
    const c = DEV_GLOWS[gradient] ?? DEV_GLOWS.blue;
    return (
      <div
        onClick={onClick}
        className={cn(
          'group relative overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg',
          compact ? 'p-3' : 'p-5',
          onClick && 'cursor-pointer',
          className
        )}
        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
      >
        {/* Decorative corner glow */}
        <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full blur-2xl transition-opacity group-hover:opacity-100 opacity-60 pointer-events-none"
          style={{ background: c.glow }} />

        <div className="relative flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2.5 truncate">{label}</p>
            <div className="flex flex-wrap items-baseline gap-1.5">
              <p className="text-2xl font-black text-white leading-none tracking-tight">{value}</p>
              {trend != null && trend !== '' && (
                <span className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold text-emerald-450 bg-emerald-500/10 border border-emerald-500/20">
                  <span>↗</span> {trend}
                </span>
              )}
            </div>
            {!compact && sub != null && sub !== '' && (
              <p className="text-[11px] text-slate-600 mt-2.5 truncate">{sub}</p>
            )}
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl animate-pulse-subtle"
            style={{ background: c.bg, border: `1px solid ${c.border}` }}>
            <Icon className={cn('h-5 w-5', c.icon)} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative overflow-hidden rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-md bg-white dark:bg-[#050b18]/80 border-slate-200/60 dark:border-slate-800/60',
        compact ? 'p-3 shadow-sm' : 'p-4 shadow-md',
        onClick && 'cursor-pointer',
        className,
      )}
    >
      <div className="relative flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <p className={cn("truncate font-semibold text-slate-555 dark:text-slate-400", compact ? "text-[10px]" : "text-[11px]")}>{label}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
            <p className={cn("font-black leading-none text-slate-900 dark:text-white", compact ? "text-lg" : "text-xl")}>{value}</p>
            {trend != null && trend !== '' && (
              <span className={cn(
                "inline-flex items-center gap-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
                compact ? "px-1.5 py-0.5 text-[8.5px]" : "px-1.5 py-0.5 text-[10px]"
              )}>
                <span className={cn(compact ? "text-[8px]" : "text-[9px]")}>↗</span> {trend}
              </span>
            )}
          </div>
          {!compact && sub != null && sub !== '' && (
            <p className="mt-1 truncate text-[10px] font-medium text-slate-655 dark:text-slate-450">{sub}</p>
          )}
        </div>
        <div className={cn(
          "flex shrink-0 items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800",
          compact ? "h-9 w-9" : "h-11 w-11"
        )}>
          <Icon className={cn("text-[#10b981] dark:text-emerald-400", compact ? "h-4 w-4" : "h-5 w-5")} />
        </div>
      </div>
    </div>
  );
}
