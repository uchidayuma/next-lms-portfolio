import { cloneElement, isValidElement, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "size"> {
  variant?: "primary" | "secondary" | "ghost" | "outline";
  asChild?: boolean;
  size?: "sm" | "md" | "lg";
  children?: ReactNode;
}

const base =
  "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-0 disabled:opacity-50 disabled:pointer-events-none";

const variants: Record<Exclude<ButtonProps["variant"], undefined>, string> = {
  primary: "bg-[var(--color-accent)] text-white hover:opacity-90",
  secondary:
    "bg-[var(--color-surface)] text-[var(--color-fg)] border border-[var(--color-border)] hover:border-[color-mix(in_oklab,var(--color-accent)_50%,var(--color-border)_50%)]",
  ghost: "bg-transparent text-[var(--color-fg)] hover:bg-white/5",
  outline:
    "bg-transparent text-[var(--color-fg)] border border-[var(--color-border)] hover:border-[color-mix(in_oklab,var(--color-accent)_50%,var(--color-border)_50%)] hover:bg-white/5",
};

const sizes: Record<Exclude<ButtonProps["size"], undefined>, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
};

export function Button({
  className,
  variant = "primary",
  asChild = false,
  size = "md",
  children,
  ...props
}: ButtonProps) {
  const classes = cn(base, variants[variant], sizes[size], className);

  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<any>;
    return cloneElement(child, {
      ...props,
      className: cn(child.props.className, classes),
    });
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}
