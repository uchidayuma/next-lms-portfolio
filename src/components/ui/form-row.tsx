import { ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface FormRowProps {
  id: string;
  label?: string;
  description?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export default function FormRow({
  id,
  label,
  description,
  error,
  required,
  className,
  children,
}: FormRowProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label ? (
        <div className="flex items-center gap-1">
          <Label htmlFor={id}>
            {label}
          </Label>
          {required ? (
            <span aria-hidden="true" className="text-red-600">
              *
            </span>
          ) : null}
        </div>
      ) : null}
      {children}
      {description && !error && (
        <p className="text-xs text-foreground/70">{description}</p>
      )}
      {error && (
        <p className="text-xs text-red-600">{error}</p>
      )}
    </div>
  );
}
