'use client';

import { cn } from '@/lib/utils';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-md bg-[color-mix(in_oklab,var(--color-fg)_12%,transparent)]',
        className,
      )}
    />
  );
}
