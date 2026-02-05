import { db } from "@/lib/db";

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const users = await db.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      updatedAt: true
    },
    orderBy: { createdAt: 'desc' }
  });

  const formatDate = (value?: Date | null) => {
    if (!value) return '-';
    try {
      return new Date(value).toLocaleString('ja-JP');
    } catch {
      return String(value);
    }
  };

  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">ユーザー管理</h1>
        <p className="text-sm text-foreground/70">登録済みユーザーの一覧と権限を確認できます。</p>
      </header>

      <div className="overflow-hidden rounded-lg border border-token bg-[var(--color-surface)]">
        <table className="min-w-full divide-y divide-[var(--color-border)] text-sm">
          <thead className="bg-[color-mix(in_oklab,var(--color-surface)_96%,transparent)]">
            <tr className="text-left">
              <th className="px-4 py-3 font-medium">メールアドレス</th>
              <th className="px-4 py-3 font-medium">表示名</th>
              <th className="px-4 py-3 font-medium">権限</th>
              <th className="px-4 py-3 font-medium">登録日</th>
              <th className="px-4 py-3 font-medium">最終更新</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {users.map((user) => (
              <tr key={user.id}>
                <td className="px-4 py-3 text-foreground">{user.email ?? '-'}</td>
                <td className="px-4 py-3 text-foreground/80">{user.name ?? '-'}</td>
                <td className="px-4 py-3 text-foreground/80">{user.role}</td>
                <td className="px-4 py-3 text-foreground/70">{formatDate(user.createdAt)}</td>
                <td className="px-4 py-3 text-foreground/70">{formatDate(user.updatedAt)}</td>
              </tr>
            ))}
            {users.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-center text-sm text-foreground/60" colSpan={5}>
                  ユーザーがまだ登録されていません。
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
