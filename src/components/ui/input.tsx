import { cn } from '@/lib/utils';
import type { InputHTMLAttributes } from 'react';

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full rounded-2xl border border-brand-900/15 bg-white/90 px-4 py-3 text-sm text-brand-950 placeholder:text-brand-900/40 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-brand-500/20 dark:bg-[#03060f] dark:text-brand-50 dark:placeholder:text-brand-100/35',
        className,
      )}
      {...props}
    />
  );
}
