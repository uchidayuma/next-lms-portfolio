'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  invalid?: boolean;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, invalid, ...props }, ref) => {
    return (
      <input
        ref={ref}
        type="checkbox"
        className={cn(
          'h-4 w-4 shrink-0 rounded border [var(--color-border)]',
          'text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 [color-mix(in_oklab,var(--color-accent)_60%,transparent)]',
          'disabled:cursor-not-allowed disabled:opacity-50 align-middle',
          invalid && 'ring-2 ring-red-500/50',
          className
        )}
        {...props}
      />
    );
  }
);
Checkbox.displayName = 'Checkbox';
