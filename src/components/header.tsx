'use client';

import { useEffect, useState } from "react";
import type { SVGProps } from "react";
import { usePathname } from "next/navigation";
import Container from "@/components/container";
import Logo from "@/components/logo";
import { Link } from "@/components/ui/link";
import AuthLinks from "@/components/auth/auth-links";

const MOBILE_NAV_ID = "site-mobile-nav";

function MenuIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function CloseIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleKeydown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-token bg-[color-mix(in_oklab,var(--color-surface)_80%,transparent)]/80 backdrop-blur-sm">
      <Container className="flex h-14 items-center justify-between gap-3">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm sm:flex">
          <Link href="/" underline={false}>ホーム</Link>
          <Link href="/catalog" underline={false}>コース一覧</Link>
        </nav>
        <div className="hidden sm:flex">
          <AuthLinks />
        </div>
        <button
          type="button"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] text-sm text-foreground/80 transition hover:bg-white/10 sm:hidden"
          aria-expanded={mobileOpen}
          aria-controls={MOBILE_NAV_ID}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <span className="sr-only">メニューを開閉</span>
          {mobileOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
      </Container>
      {mobileOpen ? (
        <div id={MOBILE_NAV_ID} className="sm:hidden border-t border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)]">
          <Container className="py-4 space-y-4">
            <nav className="flex flex-col gap-2 text-sm">
              <Link href="/" underline={false} className="rounded-md px-3 py-2 hover:bg-white/5" onClick={() => setMobileOpen(false)}>
                ホーム
              </Link>
              <Link href="/catalog" underline={false} className="rounded-md px-3 py-2 hover:bg-white/5" onClick={() => setMobileOpen(false)}>
                コース一覧
              </Link>
            </nav>
            <div className="border-t border-token/60 pt-4">
              <AuthLinks orientation="vertical" onNavigate={() => setMobileOpen(false)} />
            </div>
          </Container>
        </div>
      ) : null}
    </header>
  );
}
