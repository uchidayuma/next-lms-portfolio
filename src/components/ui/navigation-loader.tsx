'use client';

import { useEffect, useState, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

function NavigationLoaderContent() {
  const [isNavigating, setIsNavigating] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    setIsNavigating(false);
  }, [pathname, searchParams]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a');
      if (!target) return;

      const href = target.getAttribute('href');
      if (!href || href.startsWith('http') || href.startsWith('#') || target.target === '_blank') return;

      // Don't show loader if clicking on the current link with same params
      // But for simplicity and "responsiveness" feel, showing it is okay even for same-page links if they trigger a fetch
      setIsNavigating(true);
    };

    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, []);

  if (!isNavigating) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] flex items-start justify-center pt-6">
      <div className="flex items-center gap-3 rounded-full bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)]/95 px-4 py-2 text-sm font-medium text-foreground shadow-lg ring-1 ring-black/10 dark:ring-white/10 animate-in fade-in zoom-in-95 duration-200">
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--color-accent)] border-r-transparent"
        />
        <span>ロード中…</span>
      </div>
    </div>
  );
}

export function NavigationLoader() {
  return (
    <Suspense fallback={null}>
      <NavigationLoaderContent />
    </Suspense>
  );
}
