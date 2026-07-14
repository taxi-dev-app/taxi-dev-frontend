'use client';

import { useUIStore, ToastType } from '@/store/ui';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const icons: Record<ToastType, React.FC<any>> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
};

const styles: Record<ToastType, string> = {
  success: 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
  error: 'bg-red-50 text-red-900 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20',
  info: 'bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20',
  warning: 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20',
};

const iconStyles: Record<ToastType, string> = {
  success: 'text-emerald-500',
  error: 'text-red-500',
  info: 'text-blue-500',
  warning: 'text-amber-500',
};

export function GlobalToaster() {
  const { toasts, dismissToast, removeToast } = useUIStore();

  return (
    <div className="fixed left-1/2 top-4 z-[1000] flex max-h-screen w-[calc(100vw-2rem)] -translate-x-1/2 flex-col gap-2 sm:w-auto">
      {toasts.map((toast) => {
        const type = toast.type || 'info';
        const Icon = icons[type];

        return (
          <div
            key={toast.id}
            onAnimationEnd={() => {
              if (toast.isDismissing) {
                removeToast(toast.id);
              }
            }}
            className={cn(
              'pointer-events-auto flex w-full items-start gap-3 rounded-xl border p-4 shadow-xl transition-all ease-out',
              toast.isDismissing ? 'animate-toast-out' : 'animate-toast-in',
              'sm:w-[350px]',
              styles[type]
            )}
          >
            <Icon className={cn('h-5 w-5 shrink-0 mt-0.5', iconStyles[type])} />
            <div className="flex-1 space-y-1">
              <h3 className="text-sm font-semibold leading-none tracking-tight">{toast.title}</h3>
              {toast.message && (
                <p className="text-sm opacity-90 mt-1">{toast.message}</p>
              )}
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="shrink-0 rounded-md p-1 opacity-50 transition-opacity hover:opacity-100"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
