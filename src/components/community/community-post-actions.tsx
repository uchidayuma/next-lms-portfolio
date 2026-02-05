'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

type CommunityPostActionsProps = {
  postId: string;
  initialContent: string;
  canEdit: boolean;
  canDelete: boolean;
};

export function CommunityPostActions({
  postId,
  initialContent,
  canEdit,
  canDelete,
}: CommunityPostActionsProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(initialContent);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEditing) {
      setDraft(initialContent);
    }
  }, [initialContent, isEditing]);

  const showActions = canEdit || canDelete;
  if (!showActions) return null;

  async function handleDelete() {
    if (!confirm('この投稿を削除しますか？返信も合わせて削除されます。')) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const message = data?.error ?? '削除に失敗しました。';
        alert(message);
        return;
      }
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : '削除に失敗しました。');
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setError(null);
    setIsSaving(true);
    try {
      const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: draft }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? '更新に失敗しました。');
        return;
      }
      setIsEditing(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新に失敗しました。');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-2 text-right">
      <div className="flex items-center gap-2 justify-end">
        {canEdit ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setError(null);
              setIsEditing((prev) => !prev);
            }}
          >
            {isEditing ? '編集を閉じる' : '編集'}
          </Button>
        ) : null}
        {canDelete ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? '削除中…' : '削除'}
          </Button>
        ) : null}
      </div>
      {isEditing ? (
        <form onSubmit={handleSave} className="space-y-2">
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={5}
            required
            disabled={isSaving}
          />
          {error ? <div className="text-xs text-red-500">{error}</div> : null}
          <div className="flex items-center justify-end gap-2">
            <Button type="submit" size="sm" disabled={isSaving}>
              {isSaving ? '保存中…' : '保存する'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setIsEditing(false);
                setDraft(initialContent);
                setError(null);
              }}
              disabled={isSaving}
            >
              キャンセル
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
