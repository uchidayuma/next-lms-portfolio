import Link from "next/link";

export default function Logo() {
  return (
    <Link href="/" className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <span className="inline-block h-6 w-6 rounded bg-foreground text-background text-xs grid place-items-center">A</span>
      <span>Next LMS</span>
    </Link>
  );
}
