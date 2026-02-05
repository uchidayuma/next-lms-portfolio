import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { CommunityPostComposer } from "@/components/community/community-post-composer";
import { CommunityPostActions } from "@/components/community/community-post-actions";
import { CommunityReplyComposer } from "@/components/community/community-reply-composer";
import { CommunityPostHistory } from "@/components/community/community-post-history";

interface TopicPageProps {
  params: { topicId: string };
}

type Topic = {
  id: string;
  title: string;
  description: string | null;
  locked: boolean;
  pinned: boolean;
  created_at: string;
};



type PostRow = {
  id: string;
  content: string;
  created_at: string | null;
  updated_at: string | null;
  parent_id: string | null;
  user_id: string;
  user: {
    id: string;
    display_name: string | null;
    email: string | null;
  } | null;
  last_editor_id: string | null;
  last_editor: {
    id: string;
    display_name: string | null;
    email: string | null;
  } | null;
  edits?: Array<{
    id: string;
    editor_id: string;
    prior_content: string;
    updated_content: string;
    created_at: string | null;
    editor: {
      id: string;
      display_name: string | null;
      email: string | null;
    } | null;
  }> | null;
};

function formatDateTime(value: string | null) {
  if (!value) return "-";
  try {
    return new Date(value).toLocaleString("ja-JP");
  } catch {
    return value;
  }
}

export default async function CommunityTopicPage({ params }: TopicPageProps) {
  const topicId = decodeURIComponent(params.topicId);
  let supabase = null;
  try {
    supabase = await createServerClient();
  } catch (e) {
    console.error(e);
  }

  if (!supabase) {
    return (
      <section className="space-y-4">
        <div className="text-xs text-foreground/60">
          <Link className="underline" href="/dashboard/community">
            コミュニティ一覧に戻る
          </Link>
        </div>
        <div className="rounded border border-token bg-[var(--color-surface)] p-6 text-sm text-red-500">
          トピック情報の取得に失敗しました。ネットワーク状況を確認して再度お試しください。
        </div>
      </section>
    );
  }

  const topicResult = await supabase
    .from("community_topics")
    .select("id, title, description, locked, pinned, created_at")
    .filter("id", "eq", topicId)
    .maybeSingle<Topic>();

  const topic = topicResult.data;
  const topicError = topicResult.error;

  if (topicError) {
    if (topicError.code === "PGRST116") {
      notFound();
    }
    return (
      <section className="space-y-4">
        <div className="text-xs text-foreground/60">
          <Link className="underline" href="/dashboard/community">
            コミュニティ一覧に戻る
          </Link>
        </div>
        <div className="rounded border border-token bg-[var(--color-surface)] p-6 text-sm text-red-500">
          {topicError.message}
        </div>
      </section>
    );
  }

  if (!topic) {
    notFound();
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const currentUserId = sessionData?.session?.user.id ?? null;
  let isAdmin = false;
  if (currentUserId) {
        const profileResult = await supabase
          .from("users")
          .select("role")
          .filter("id", "eq", currentUserId)
          .maybeSingle<{ role: "user" | "admin" }>();
        const profile = profileResult.data;
        isAdmin = profile?.role === "admin";
  }

  const postsResult = await supabase
    .from("community_posts")
    .select(
      `
        id,
        content,
        created_at,
        updated_at,
        parent_id,
        user_id,
        last_editor_id,
        user:users(id, display_name, email),
        last_editor:users!community_posts_last_editor_id_fkey(id, display_name, email),
        edits:community_post_edits(
          id,
          editor_id,
          prior_content,
          updated_content,
          created_at,
          editor:users(id, display_name, email)
        )
      `
    )
    .filter("topic_id", "eq", topic.id)
    .order("created_at", { ascending: true })
    .returns<PostRow[]>();

  const postsData = postsResult.data;
  const postsError = postsResult.error;

  if (postsError) {
    return (
      <section className="space-y-4">
        <div className="text-xs text-foreground/60">
          <Link className="underline" href="/dashboard/community">
            コミュニティ一覧に戻る
          </Link>
        </div>
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">{topic.title}</h1>
          {topic.description ? (
            <p className="text-sm text-foreground/70 whitespace-pre-wrap">
              {topic.description}
            </p>
          ) : null}
          <p className="text-xs text-foreground/60">
            作成日時: {formatDateTime(topic.created_at)}
          </p>
        </header>
        <div className="rounded border border-token bg-[var(--color-surface)] p-6 text-sm text-red-500">
          投稿の取得に失敗しました。しばらくしてから再度お試しください。
        </div>
      </section>
    );
  }

  const posts = postsData ?? [];
  const parentPosts = posts.filter((post) => post.parent_id === null);
  const repliesByParent = posts.reduce<Record<string, PostRow[]>>((acc, post) => {
    if (!post.parent_id) return acc;
    if (!acc[post.parent_id]) {
      acc[post.parent_id] = [];
    }
    acc[post.parent_id].push(post);
    return acc;
  }, {});

  const isLoggedIn = !!sessionData?.session;
  const canPost = isLoggedIn && !topic.locked;
  const postDisabledMessage = isLoggedIn
    ? topic.locked
      ? "このトピックはロックされているため投稿できません。"
      : null
    : "投稿するにはログインしてください。";
  const replyDisabledMessage = isLoggedIn
    ? topic.locked
      ? "このトピックはロックされているため返信できません。"
      : null
    : "返信するにはログインしてください。";

  return (
    <section className="space-y-6">
      <div className="text-xs text-foreground/60">
        <Link className="underline" href="/dashboard/community">
          コミュニティ一覧に戻る
        </Link>
      </div>

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-wide">
          {topic.pinned ? (
            <span className="rounded bg-[var(--color-accent)]/15 px-2 py-0.5 text-[var(--color-accent)]">
              ピン留め
            </span>
          ) : null}
          {topic.locked ? (
            <span className="rounded bg-red-500/10 px-2 py-0.5 text-red-400">
              ロック中
            </span>
          ) : (
            <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-emerald-500">
              投稿可能
            </span>
          )}
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{topic.title}</h1>
        {topic.description ? (
          <p className="text-sm text-foreground/70 whitespace-pre-wrap">
            {topic.description}
          </p>
        ) : null}
        <p className="text-xs text-foreground/60">
          作成日時: {formatDateTime(topic.created_at)}
        </p>
      </header>

      {topic.locked ? (
        <div className="rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] p-4 text-sm text-foreground/70">
          このトピックはロックされています。新しい投稿や返信は行えませんが、既存の会話を閲覧できます。
        </div>
      ) : null}

      <CommunityPostComposer
        topicId={topic.id}
        canPost={canPost}
        disabledMessage={postDisabledMessage}
      />

      {parentPosts.length === 0 ? (
        <div className="rounded border border-dashed border-token p-6 text-sm text-foreground/70">
          まだ投稿がありません。最初のメッセージを投稿して会話を始めましょう。
        </div>
      ) : (
        <div className="space-y-4">
          {parentPosts.map((post) => {
            const authorName =
              post.user?.display_name ||
              post.user?.email ||
              "匿名ユーザー";
            const replies = repliesByParent[post.id] ?? [];
            const canModerate = isAdmin || (currentUserId && post.user_id === currentUserId);
            const postEdited =
              post.updated_at && post.updated_at !== post.created_at;
            const postEdits = Array.isArray(post.edits) ? post.edits : [];
            const lastEditorName =
              post.last_editor?.display_name ||
              post.last_editor?.email ||
              (post.last_editor_id && post.last_editor_id === post.user_id ? authorName : null);
            return (
              <article
                key={post.id}
                className="space-y-3 rounded border border-token bg-[var(--color-surface)] p-5"
              >
                <header className="flex flex-wrap items-center justify-between gap-3 text-xs text-foreground/60">
                  <span className="font-medium text-foreground">{authorName}</span>
                  <div className="flex items-center gap-2">
                    <time>{formatDateTime(post.created_at)}</time>
                    {postEdited ? (
                      <span
                        className="rounded bg-black/5 px-2 py-0.5 text-[10px] text-foreground/70"
                        title={`最終編集: ${formatDateTime(post.updated_at)}`}
                      >
                        編集済み
                      </span>
                    ) : null}
                  </div>
                </header>
                <p className="text-sm text-foreground/80 whitespace-pre-wrap leading-relaxed">
                  {post.content}
                </p>
                {postEdited ? (
                  <p className="text-xs text-foreground/60">
                    最終編集:{" "}
                    {lastEditorName ?? "不明なユーザー"} • {formatDateTime(post.updated_at)}
                  </p>
                ) : null}
                <CommunityPostActions
                  postId={post.id}
                  initialContent={post.content}
                  canEdit={!!canModerate}
                  canDelete={!!canModerate}
                />
                <CommunityPostHistory edits={postEdits} />
                {replies.length > 0 ? (
                  <div className="space-y-3 rounded border border-token/60 bg-[color-mix(in_oklab,var(--color-surface)_95%,transparent)] p-4">
                    <div className="text-xs font-medium uppercase tracking-wide text-foreground/60">
                      {replies.length} 件の返信
                    </div>
                    <div className="space-y-3">
                      {replies.map((reply) => {
                        const replyAuthor =
                          reply.user?.display_name ||
                          reply.user?.email ||
                          "匿名ユーザー";
                        const replyModerate =
                          isAdmin || (currentUserId && reply.user_id === currentUserId);
                        const replyEdited =
                          reply.updated_at && reply.updated_at !== reply.created_at;
                        const replyEdits = Array.isArray(reply.edits) ? reply.edits : [];
                        const replyLastEditorName =
                          reply.last_editor?.display_name ||
                          reply.last_editor?.email ||
                          (reply.last_editor_id && reply.last_editor_id === reply.user_id
                            ? replyAuthor
                            : null);
                        return (
                          <div
                            key={reply.id}
                            className="space-y-2 rounded border border-token/50 bg-[var(--color-surface)] p-3 text-sm"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-foreground/60">
                              <span className="font-medium text-foreground">{replyAuthor}</span>
                              <div className="flex items-center gap-2">
                                <time>{formatDateTime(reply.created_at)}</time>
                                {replyEdited ? (
                                  <span
                                    className="rounded bg-black/5 px-2 py-0.5 text-[10px] text-foreground/70"
                                    title={`最終編集: ${formatDateTime(reply.updated_at)}`}
                                  >
                                    編集済み
                                  </span>
                                ) : null}
                              </div>
                            </div>
                            <p className="whitespace-pre-wrap leading-relaxed text-foreground/80">
                              {reply.content}
                            </p>
                            {replyEdited ? (
                              <p className="text-[11px] text-foreground/60">
                                最終編集:{" "}
                                {replyLastEditorName ?? "不明なユーザー"} • {formatDateTime(reply.updated_at)}
                              </p>
                            ) : null}
                            <CommunityPostActions
                              postId={reply.id}
                              initialContent={reply.content}
                              canEdit={!!replyModerate}
                              canDelete={!!replyModerate}
                            />
                            <CommunityPostHistory edits={replyEdits} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
                <CommunityReplyComposer
                  topicId={topic.id}
                  parentId={post.id}
                  canReply={canPost}
                  disabledMessage={replyDisabledMessage}
                />
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
