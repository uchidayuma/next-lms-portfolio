'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, invalid, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          'h-10 w-full rounded-md bg-transparent px-3 py-2 text-sm border border-[var(--color-border)]',
          'focus:outline-none focus:ring-2 focus:ring-[color-mix(in_oklab,var(--color-accent)_60%,transparent)]',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'appearance-none pr-8 [background-image:linear-gradient(45deg,transparent_50%,currentColor_50%),linear-gradient(135deg,currentColor_50%,transparent_50%),linear-gradient(to_right,transparent,transparent)] [background-position:calc(100%_-_20px)_50%,calc(100%_-_15px)_50%,calc(100%_-_2.5em)_50%] [background-size:5px_5px,5px_5px,1px_1.5em] [background-repeat:no-repeat]',
          invalid && 'ring-red-500/50 focus:ring-red-500/50',
          className
        )}
        {...props}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = 'Select';
