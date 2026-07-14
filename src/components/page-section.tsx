import { cn } from '@/lib/utils';
import { EcosystemSupport } from './ecosystem-support';

interface PageSectionProps {
  eyebrow?: string;
  title: string;
  description?: string;
  className?: string;
  passengerSupport?: string;
  driverSupport?: string;
}

export function PageSection({ eyebrow, title, description, className, passengerSupport, driverSupport }: PageSectionProps) {
  return (
    <div className={cn('space-y-2', className)}>
      {eyebrow ? (
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
          {eyebrow}
        </p>
      ) : null}
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">{title}</h1>
      {description ? (
        <p className="max-w-2xl text-sm text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
      {passengerSupport && driverSupport ? (
        <EcosystemSupport passenger={passengerSupport} driver={driverSupport} />
      ) : null}
    </div>
  );
}

