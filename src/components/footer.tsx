import Container from "@/components/container";
import { Link } from "@/components/ui/link";
import { siteConfig } from "@/config/site";

export default function Footer() {
  return (
    <footer className="border-t border-token py-10 mt-20 bg-[var(--color-surface)]/40">
      <Container className="text-sm text-foreground/70 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p>© {new Date().getFullYear()} {siteConfig.name}. All rights reserved.</p>
        <nav className="flex items-center gap-4">
          <Link href="/privacy">プライバシー</Link>
          <Link href="/terms">利用規約</Link>
        </nav>
      </Container>
    </footer>
  );
}
