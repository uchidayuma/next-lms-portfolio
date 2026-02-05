import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type AdminStatCardProps = {
  title: string;
  value: string | number;
  description?: string;
  icon?: ReactNode;
  className?: string;
  testId?: string;
};

export function AdminStatCard({ title, value, description, icon, className, testId }: AdminStatCardProps) {
  return (
    <div
      data-testid={testId}
      className={cn(
        'rounded-lg border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] p-4 shadow-sm',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="text-xs font-medium uppercase tracking-[0.2em] text-foreground/60">{title}</div>
          <div className="text-2xl font-semibold text-foreground">{value}</div>
          {description ? <p className="text-sm text-foreground/70">{description}</p> : null}
        </div>
        {icon ? <div className="text-2xl text-[var(--color-accent)]">{icon}</div> : null}
      </div>
    </div>
  );
}
