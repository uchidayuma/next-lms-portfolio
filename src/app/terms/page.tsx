import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "利用規約",
};

export default function TermsPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold tracking-tight">利用規約</h1>
      <p className="text-foreground/80 max-w-prose">
        このページは利用規約のサンプルです。実際の規約内容に差し替えてください。
      </p>
    </section>
  );
}
