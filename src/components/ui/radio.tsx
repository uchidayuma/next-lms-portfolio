'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface RadioProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  invalid?: boolean;
}

export const Radio = React.forwardRef<HTMLInputElement, RadioProps>(
  ({ className, invalid, ...props }, ref) => (
    <input
      ref={ref}
      type="radio"
      className={cn(
        'h-4 w-4 shrink-0 rounded-full border [var(--color-border)]',
        'text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 [color-mix(in_oklab,var(--color-accent)_60%,transparent)]',
        'disabled:cursor-not-allowed disabled:opacity-50 align-middle',
        invalid && 'ring-2 ring-red-500/50',
        className
      )}
      {...props}
    />
  )
);
Radio.displayName = 'Radio';

export function RadioGroup({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('space-y-2', className)} {...props}>
      {children}
    </div>
  );
}
