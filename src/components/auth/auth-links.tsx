'use client';

import { Button } from '@/components/ui/button';
import { Link } from '@/components/ui/link';
import { useSession, signOut } from 'next-auth/react';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';

interface AuthLinksProps {
  orientation?: 'horizontal' | 'vertical';
  onNavigate?: () => void;
}

export default function AuthLinks({ orientation = 'horizontal', onNavigate }: AuthLinksProps = {}) {
  const { data: session, status } = useSession();
  const loading = status === 'loading';
  const isVertical = orientation === 'vertical';
  const pathname = usePathname();

  if (loading) {
    return (
      <div
        className={cn(
          'animate-pulse rounded-md bg-gray-200',
          isVertical ? 'h-10 w-full bg-gray-300/40 dark:bg-white/10' : 'h-8 w-36',
        )}
      />
    );
  }

  if (session?.user) {
    const isAdmin = session.user.role === 'admin';
    return (
      <div
        className={cn(
          'text-sm',
          isVertical ? 'flex flex-col gap-3' : 'flex items-center gap-3',
        )}
      >
        {isAdmin ? (
          <Link
            href="/admin"
            underline={false}
            onClick={onNavigate}
            className={cn(
              isVertical &&
              'block w-full rounded-md border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] px-3 py-2 text-center font-medium',
            )}
          >
            管理者ダッシュボード
          </Link>
        ) : (
          <Link
            href="/profile"
            underline={false}
            onClick={onNavigate}
            className={cn(
              isVertical &&
              'block w-full rounded-md border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] px-3 py-2 text-center font-medium',
            )}
          >
            アカウント設定
          </Link>
        )}
        <Button
          variant={isVertical ? 'secondary' : 'ghost'}
          className={cn(isVertical && 'w-full justify-center')}
          onClick={() => {
            signOut({ callbackUrl: '/' });
            if (onNavigate) onNavigate();
          }}
        >
          ログアウト
        </Button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'text-sm',
        isVertical ? 'flex flex-col gap-3' : 'flex items-center gap-4',
      )}
    >
      <Link
        href="/login"
        underline={false}
        onClick={onNavigate}
        className={cn(
          isVertical &&
          'block w-full rounded-md border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] px-3 py-2 text-center font-medium',
        )}
      >
        ログイン
      </Link>
      {/* Registration link if needed */}
    </div>
  );
}
