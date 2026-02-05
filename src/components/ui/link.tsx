import NextLink, { LinkProps as NextLinkProps } from "next/link";
import { AnchorHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface LinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">,
    NextLinkProps {
  underline?: boolean;
}

export function Link({ className, underline = true, ...props }: LinkProps) {
  return (
    <NextLink
      className={cn(
        "text-[color-mix(in_oklab,var(--color-fg)_85%,transparent)] hover:text-[var(--color-accent-2)]",
        underline && "underline underline-offset-4 decoration-black/30 dark:decoration-white/30 hover:decoration-current",
        className
      )}
      {...props}
    />
  );
}
