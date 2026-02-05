'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

type NavItem = {
  href: string;
  label: string;
};

const NAV_ITEMS: NavItem[] = [
  { href: '/admin', label: 'ダッシュボード' },
  { href: '/admin/courses', label: 'コース' },
  { href: '/admin/plans', label: 'プラン' },
  { href: '/admin/orders', label: '注文' },
  { href: '/admin/enrollments', label: '受講管理' },
  { href: '/admin/users', label: 'ユーザー' },
];

export default function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-row flex-wrap gap-2 md:flex-col">
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'rounded px-3 py-2 text-sm font-medium transition',
              active
                ? 'bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] text-foreground'
                : 'text-foreground/70 hover:bg-white/5 hover:text-foreground',
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
