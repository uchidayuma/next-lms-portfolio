'use client';

import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { useSession } from 'next-auth/react';

type ObjectiveItem = {
  id: string;
  title: string;
  description?: string | null;
  orderIndex: number;
  completed: boolean;
};

interface ObjectiveListProps {
  lessonId: string;
  readOnly?: boolean;
  onChange?: () => void;
}

const queryKey = (lessonId: string) => ['lesson-objectives', lessonId];

export function ObjectiveList({ lessonId, readOnly = false, onChange }: ObjectiveListProps) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const hasSession = !!session?.user;

  const fetchObjectives = useCallback(async () => {
    const res = await fetch(`/api/lessons/${lessonId}/objectives`);
    if (!res.ok) throw new Error('Failed to fetch objectives');
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data.objectives as ObjectiveItem[];
  }, [lessonId]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: queryKey(lessonId),
    queryFn: fetchObjectives,
    enabled: !!lessonId,
  });

  const [xpFeedback, setXpFeedback] = useState<{ id: string; amount: number } | null>(null);

  const toggleMutation = useMutation({
    mutationFn: async (payload: { objectiveId: string; completed: boolean }) => {
      const res = await fetch(`/api/objectives/${encodeURIComponent(payload.objectiveId)}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: payload.completed }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || '学習目標の更新に失敗しました。');
      }
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKey(lessonId) });
      queryClient.invalidateQueries({ queryKey: ['gamification'] }); // Refresh level display
      if (onChange) onChange();

      if (data.gamification && data.gamification.xpGained > 0) {
        setXpFeedback({ id: variables.objectiveId, amount: data.gamification.xpGained });
        setTimeout(() => setXpFeedback(null), 2000);
      }
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <Skeleton key={idx} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded border border-token bg-[var(--color-surface)] p-4 text-sm text-red-400">
        学習目標を読み込めませんでした。
        <div className="mt-1 text-xs text-foreground/60">{error instanceof Error ? error.message : String(error)}</div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded border border-dashed border-token p-4 text-sm text-foreground/70">
        このレッスンには学習目標が設定されていません。
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <ul className="space-y-3">
        {data.map((objective) => (
          <li
            key={objective.id}
            className="group relative flex items-start gap-3 rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] p-3 transition-colors hover:bg-[color-mix(in_oklab,var(--color-surface)_95%,transparent)]"
          >
            <Checkbox
              id={`objective-${objective.id}`}
              checked={objective.completed}
              onChange={(event) => {
                if (readOnly || !hasSession) return;
                toggleMutation.mutate({ objectiveId: objective.id, completed: event.target.checked });
              }}
              disabled={readOnly || !hasSession || toggleMutation.isPending}
            />
            <div className="space-y-1 text-sm flex-1">
              <label className="font-medium leading-tight cursor-pointer" htmlFor={`objective-${objective.id}`}>
                {objective.title}
              </label>
              {objective.description ? (
                <p className="text-xs text-foreground/70 whitespace-pre-wrap">{objective.description}</p>
              ) : null}
            </div>

            {xpFeedback?.id === objective.id && (
              <div className="absolute right-2 -top-1 z-10 animate-out fade-out slide-out-to-top-8 duration-2000 fill-mode-forwards pointer-events-none">
                <span className="inline-flex items-center rounded-full border border-token bg-[var(--color-surface)] px-2 py-1 text-xs font-bold text-[var(--color-accent)] shadow-lg ring-1 ring-black/5">
                  +{xpFeedback.amount} XP
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>
      {!readOnly && !hasSession ? (
        <p className="text-xs text-foreground/60">チェック状況を保存するにはログインしてください。</p>
      ) : null}
    </div>
  );
}
