'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

type CommunityReplyComposerProps = {
  topicId: string;
  parentId: string;
  canReply: boolean;
  disabledMessage?: string | null;
};

export function CommunityReplyComposer({
  topicId,
  parentId,
  canReply,
  disabledMessage,
}: CommunityReplyComposerProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!canReply) {
    return disabledMessage ? (
      <p className="text-xs text-foreground/60">{disabledMessage}</p>
    ) : null;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/community/topics/${encodeURIComponent(topicId)}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, parentId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? '返信に失敗しました。');
        return;
      }
      setContent('');
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : '返信に失敗しました。');
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        返信する
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <Textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        rows={4}
        placeholder="返信内容を入力してください…"
        required
        disabled={submitting}
      />
      {error ? <div className="text-xs text-red-500">{error}</div> : null}
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" disabled={submitting}>
          {submitting ? '送信中…' : '返信を送信'}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)} disabled={submitting}>
          キャンセル
        </Button>
      </div>
    </form>
  );
}
