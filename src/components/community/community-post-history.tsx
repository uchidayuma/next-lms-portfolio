import { ReactNode } from "react";

type PostHistoryEntry = {
  id: string;
  created_at: string | null;
  prior_content: string;
  updated_content: string;
  editor: {
    id: string;
    display_name: string | null;
    email: string | null;
  } | null;
};

function formatDateTime(value: string | null) {
  if (!value) return "-";
  try {
    return new Date(value).toLocaleString("ja-JP");
  } catch {
    return value;
  }
}

export function CommunityPostHistory({ edits }: { edits?: PostHistoryEntry[] | null }) {
  if (!edits || edits.length === 0) return null;

  return (
    <details className="rounded border border-token/60 bg-[color-mix(in_oklab,var(--color-surface)_94%,transparent)] p-3 text-xs text-foreground/70">
      <summary className="cursor-pointer list-none font-semibold text-foreground">
        編集履歴 ({edits.length})
      </summary>
      <div className="mt-3 space-y-3">
        {edits
          .slice()
          .sort((a, b) => {
            const aTime = a.created_at ? Date.parse(a.created_at) : 0;
            const bTime = b.created_at ? Date.parse(b.created_at) : 0;
            return bTime - aTime;
          })
          .map((edit) => {
            const editorName =
              edit.editor?.display_name || edit.editor?.email || "不明なユーザー";
            return (
              <article
                key={edit.id}
                className="space-y-2 rounded border border-token/40 bg-[var(--color-surface)] p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-foreground/60">
                  <span className="font-medium text-foreground/80">{editorName}</span>
                  <time>{formatDateTime(edit.created_at)}</time>
                </div>
                <HistoryBlock label="変更前">{edit.prior_content}</HistoryBlock>
                <HistoryBlock label="変更後">{edit.updated_content}</HistoryBlock>
              </article>
            );
          })}
      </div>
    </details>
  );
}

function HistoryBlock({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="font-medium text-foreground/70">{label}</div>
      <pre className="whitespace-pre-wrap rounded bg-black/5 p-2 text-foreground/80 dark:bg-white/10">
        {children}
      </pre>
    </div>
  );
}
