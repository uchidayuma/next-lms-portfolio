import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "プライバシーポリシー",
};

export default function PrivacyPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold tracking-tight">プライバシーポリシー</h1>
      <p className="text-foreground/80 max-w-prose">
        このページはプライバシーポリシーのサンプルです。実際の内容に差し替えてご利用ください。
      </p>
    </section>
  );
}
