import Link from "next/link";
import { PostgrestResponse } from "@supabase/supabase-js";
import { createServerClient } from "@/lib/supabase/server";
import { CommunityTopicCreator } from "@/components/community/community-topic-creator";

type CommunityTopic = {
  id: string;
  title: string;
  description: string | null;
  pinned: boolean;
  locked: boolean;
  created_at: string | null;
};

function formatDate(value: string | null) {
  if (!value) return "-";
  try {
    return new Date(value).toLocaleString("ja-JP");
  } catch {
    return value;
  }
}

export default async function CommunityIndexPage() {
  let supabase = null;
  try {
    supabase = await createServerClient();
  } catch (e) {
    console.error(e);
  }

  if (!supabase) {
    return (
      <section className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">コミュニティ</h1>
        <p className="text-sm text-red-500">
          コミュニティデータの取得に失敗しました。しばらくしてから再度お試しください。
        </p>
      </section>
    );
  }

  const { data: sessionData } = await supabase.auth.getSession();

  const topicsResult: PostgrestResponse<CommunityTopic[]> = await supabase
    .from("community_topics")
    .select("id, title, description, pinned, locked, created_at")
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false });

  const data = topicsResult.data;
  const error = topicsResult.error;

  if (error) {
    return (
      <section className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">コミュニティ</h1>
        <p className="text-sm text-red-500">{error.message}</p>
      </section>
    );
  }

  const topics: CommunityTopic[] = data ?? [];
  const canCreateTopic = !!sessionData?.session;

  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">コミュニティ</h1>
        <p className="text-sm text-foreground/70">
          コースに関する質問や情報交換を行うためのトピック一覧です。興味のあるテーマを選択して会話に参加しましょう。
        </p>
      </header>

      <CommunityTopicCreator canCreate={canCreateTopic} />

      {topics.length === 0 ? (
        <div className="rounded border border-dashed border-token p-6 text-sm text-foreground/70">
          まだ公開されているトピックがありません。管理者がトピックを作成するとここに表示されます。
        </div>
      ) : (
        <div className="overflow-hidden rounded border border-token bg-[var(--color-surface)]">
          <table className="min-w-full divide-y divide-[var(--color-border)] text-sm">
            <thead className="bg-[color-mix(in_oklab,var(--color-surface)_96%,transparent)] text-xs uppercase tracking-wide text-foreground/60">
              <tr>
                <th className="px-4 py-3 text-left">トピック</th>
                <th className="px-4 py-3 text-left">説明</th>
                <th className="px-4 py-3 text-left w-40">作成日時</th>
                <th className="px-4 py-3 text-left w-24">状態</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {topics.map((topic) => (
                <tr key={topic.id} className="transition hover:bg-white/5">
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/community/${encodeURIComponent(topic.id)}`}
                      className="font-semibold text-foreground underline-offset-4 hover:underline"
                    >
                      {topic.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-foreground/70">
                    {topic.description ?? "説明は登録されていません。"}
                  </td>
                  <td className="px-4 py-3 text-foreground/60">
                    {formatDate(topic.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1 text-[11px] uppercase tracking-wide">
                      {topic.pinned ? (
                        <span className="rounded bg-[var(--color-accent)]/15 px-2 py-0.5 text-[var(--color-accent)]">
                          ピン留め
                        </span>
                      ) : null}
                      {topic.locked ? (
                        <span className="rounded bg-red-500/10 px-2 py-0.5 text-red-500">
                          ロック中
                        </span>
                      ) : (
                        <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-emerald-500">
                          投稿可能
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
