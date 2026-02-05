'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import FormRow from '@/components/ui/form-row';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

type CommunityTopicCreatorProps = {
  canCreate: boolean;
};

export function CommunityTopicCreator({ canCreate }: CommunityTopicCreatorProps) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!canCreate) {
    return (
      <div className="rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] p-4 text-sm text-foreground/70">
        トピックを作成するにはログインしてください。
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/community/topics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'トピックの作成に失敗しました。');
        return;
      }
      setTitle('');
      setDescription('');
      setSuccess('トピックを作成しました。');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'トピックの作成に失敗しました。');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="space-y-4 rounded-lg border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] p-6">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold">新しいトピックを作成</h2>
        <p className="text-xs text-foreground/60">気になるテーマでディスカッションを始めましょう。</p>
      </header>
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormRow id="topic-title" label="タイトル" required>
          <Input
            id="topic-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="例: Supabase 認証のベストプラクティス"
            required
            disabled={submitting}
          />
        </FormRow>
        <FormRow id="topic-description" label="説明">
          <Textarea
            id="topic-description"
            rows={4}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="トピックの概要や話したい内容を記入してください（任意）"
            disabled={submitting}
          />
        </FormRow>
        {error ? <div className="text-sm text-red-500">{error}</div> : null}
        {success ? <div className="text-sm text-emerald-500">{success}</div> : null}
        <Button type="submit" disabled={submitting}>
          {submitting ? '作成中…' : 'トピックを作成'}
        </Button>
      </form>
    </section>
  );
}
