'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', invalid, ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          'flex h-10 w-full rounded-md bg-transparent px-3 py-2 text-sm border border-[var(--color-border)]',
          'placeholder:text-foreground/50 focus:outline-none focus:ring-2 focus:ring-[color-mix(in_oklab,var(--color-accent)_60%,transparent)]',
          'disabled:cursor-not-allowed disabled:opacity-50',
          invalid && 'ring-red-500/50 focus:ring-red-500/50',
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';
