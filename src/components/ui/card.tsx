import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const cardVariants = cva(
  'rounded-2xl border text-brand-950 transition-all duration-200 dark:text-brand-50',
  {
    variants: {
      variant: {
        default:
          'border-brand-900/10 bg-white shadow-sm shadow-brand-900/5 hover:border-brand-500/30 hover:shadow-md dark:border-brand-500/15 dark:bg-[#03060f]/75 dark:shadow-none dark:hover:border-brand-500/30 dark:hover:shadow-lg dark:hover:shadow-black/25',
        elevated:
          'border-brand-900/10 bg-white shadow-md shadow-brand-900/10 dark:border-brand-500/15 dark:bg-[#03060f]/80 dark:shadow-black/30',
        stat:
          'border-brand-900/10 bg-white shadow-sm hover:border-brand-500/30 hover:shadow-md dark:border-brand-500/15 dark:bg-[#03060f]/75 dark:hover:border-brand-500/25',
        interactive:
          'border-brand-900/10 bg-white shadow-sm hover:border-brand-500/40 hover:shadow-md dark:border-brand-500/15 dark:bg-[#03060f]/75 dark:hover:border-brand-500/30',
        ghost: 'border-transparent bg-transparent shadow-none hover:shadow-none',
      },
      padding: {
        default: 'p-6',
        none: 'p-0',
        sm: 'p-4',
        lg: 'p-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      padding: 'default',
    },
  },
);

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

export function Card({ className, variant, padding, ...props }: CardProps) {
  return <div className={cn(cardVariants({ variant, padding }), className)} {...props} />;
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex flex-col gap-1 border-b border-brand-900/10 px-6 pb-5 pt-6 dark:border-brand-500/15',
        className,
      )}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn('text-lg font-semibold tracking-tight text-brand-950 dark:text-brand-50', className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-sm text-brand-900/60 dark:text-brand-100/55', className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-6', className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex items-center border-t border-brand-900/10 px-6 py-4 dark:border-brand-500/15',
        className,
      )}
      {...props}
    />
  );
}
