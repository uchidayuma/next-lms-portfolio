'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

type CommunityPostComposerProps = {
  topicId: string;
  canPost: boolean;
  disabledMessage?: string | null;
};

export function CommunityPostComposer({ topicId, canPost, disabledMessage }: CommunityPostComposerProps) {
  const router = useRouter();
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!canPost) {
    return disabledMessage ? (
      <div className="rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] p-4 text-sm text-foreground/70">
        {disabledMessage}
      </div>
    ) : null;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/community/topics/${encodeURIComponent(topicId)}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? '投稿に失敗しました。');
        return;
      }
      setContent('');
      setSuccess('投稿しました。');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : '投稿に失敗しました。');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="space-y-3 rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] p-5">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold">新しい投稿を書く</h2>
        <p className="text-xs text-foreground/60">トピックに関連する質問や情報を共有しましょう。</p>
      </header>
      <form onSubmit={handleSubmit} className="space-y-3">
        <Textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="例: Supabase のメール認証を導入した際のポイントや注意点を共有します…"
          rows={5}
          required
          disabled={submitting}
        />
        {error ? <div className="text-sm text-red-500">{error}</div> : null}
        {success ? <div className="text-sm text-emerald-500">{success}</div> : null}
        <div className="flex items-center justify-end gap-2">
          <Button type="submit" disabled={submitting}>
            {submitting ? '投稿中…' : '投稿する'}
          </Button>
        </div>
      </form>
    </section>
  );
}
