'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import HlsPlayer from '@/components/video/hls-player';
import LockIcon from '@/components/icons/lock';
import PlayIcon from '@/components/icons/play';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ObjectiveList } from '@/components/objective/objective-list';
import { linkify } from '@/lib/utils';

export type CourseVideo = {
  id: string;
  title: string;
  fileUrl: string;
  provider?: string;
  providerId?: string | null;
  lessonId?: string | null;
  lessonDescription?: string | null;
  isFree?: boolean;
  objectivesTotal?: number;
  objectivesCompleted?: number;
  locked?: boolean;
};

export type CourseChapterNav = {
  id: string;
  title: string;
  description?: string | null;
  lessons: Array<{
    id: string;
    title: string;
    videoId: string | null;
    isFree: boolean;
    attachments?: {
      id: string;
      fileName: string;
      url: string;
    }[];
  }>;
};

interface CoursePlayerProps {
  videos: CourseVideo[];
  initialId?: string;
  activeVideoId?: string;
  onVideoChange?: (video: CourseVideo) => void;
  chapters?: CourseChapterNav[];
  onObjectivesChange?: () => void;
}

function isHls(url: string) {
  return /\.m3u8(\?|$)/.test(url);
}
function isBunnyEmbed(url: string) {
  return /iframe\.mediadelivery\.net\//.test(url);
}

const BUNNY_ID_REGEX = /^[a-zA-Z0-9-]+$/;

function canSignBunny(provider?: string, providerId?: string | null) {
  return (
    provider === 'bunny' &&
    typeof providerId === 'string' &&
    providerId.length > 0 &&
    BUNNY_ID_REGEX.test(providerId) &&
    !providerId.toLowerCase().startsWith('http')
  );
}

export default function CoursePlayer({ videos, initialId, activeVideoId, onVideoChange, chapters, onObjectivesChange }: CoursePlayerProps) {
  const [currentId, setCurrentId] = useState<string | undefined>(initialId ?? activeVideoId ?? videos[0]?.id);
  useEffect(() => {
    if (!activeVideoId) return;
    setCurrentId(prev => (prev === activeVideoId ? prev : activeVideoId));
  }, [activeVideoId]);
  const current = useMemo(() => videos.find(v => v.id === currentId) || videos[0], [videos, currentId]);
  const currentLesson = useMemo(() => {
    if (!current?.lessonId || !chapters) return null;
    for (const chapter of chapters) {
      const lesson = chapter.lessons.find(l => l.id === current.lessonId);
      if (lesson) return lesson;
    }
    return null;
  }, [current, chapters]);
  const videosMap = useMemo(() => new Map(videos.map((video) => [video.id, video])), [videos]);
  const hasStructuredNav = useMemo(
    () => Array.isArray(chapters) && chapters.some((chapter) => (chapter.lessons ?? []).length > 0),
    [chapters],
  );
  const structuredVideoIds = useMemo(() => {
    if (!hasStructuredNav || !chapters) return new Set<string>();
    const set = new Set<string>();
    chapters.forEach((chapter) => {
      (chapter.lessons ?? []).forEach((lesson) => {
        if (lesson.videoId) set.add(lesson.videoId);
      });
    });
    return set;
  }, [chapters, hasStructuredNav]);
  const ungroupedVideos = useMemo(() => {
    if (!hasStructuredNav) return videos;
    return videos.filter((video) => !structuredVideoIds.has(video.id));
  }, [videos, hasStructuredNav, structuredVideoIds]);
  const onVideoChangeRef = useRef(onVideoChange);

  useEffect(() => {
    onVideoChangeRef.current = onVideoChange;
  }, [onVideoChange]);

  useEffect(() => {
    if (!current) return;
    const handler = onVideoChangeRef.current;
    if (handler) handler(current);
  }, [current]);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);
  const [signError, setSignError] = useState<string | null>(null);
  const [lockedMessage, setLockedMessage] = useState<string | null>(null);

  useEffect(() => {
    setSignedUrl(null);
    setSignError(null);
    setLockedMessage(current?.locked ? '続きを見るにはご購入ください。' : null);
    if (!current || current.locked) {
      setSigning(false);
      return;
    }
    const providerId = current.providerId;
    if (canSignBunny(current.provider, providerId)) {
      let cancelled = false;
      async function attempt(retries = 2, delay = 800) {
        setSigning(true);
        try {
          const r = await fetch(`/api/stream/${providerId}`);
          if (r.status === 401 || r.status === 403) {
            if (!cancelled) {
              setLockedMessage('続きを見るにはご購入ください。');
              setSignError(null);
              setSigning(false);
            }
            return;
          }
          if (!r.ok) throw new Error('sign failed');
          const j = await r.json();
          if (!cancelled) setSignedUrl(j.url);
          setSigning(false);
          return;
        } catch {
          if (retries > 0) {
            await new Promise(res => setTimeout(res, delay));
            return attempt(retries - 1, Math.min(delay * 2, 3000));
          }
          if (!cancelled) {
            if (current?.fileUrl) {
              setSignError(null);
            } else {
              setSignError('再生リンクの取得に失敗しました。しばらくしてから再試行してください。');
            }
          }
          setSigning(false);
        }
      }
      attempt();
      return () => { cancelled = true; };
    }
  }, [current]);

  if (!current) return <div className="text-sm text-foreground/70">利用可能な動画がありません。</div>;

  const playbackUrl = lockedMessage ? '' : (signedUrl || current.fileUrl);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-3 min-w-0">
        <div className="aspect-video w-full overflow-hidden rounded bg-black/80">
          {lockedMessage ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 bg-black/60 p-6 text-center text-white/80">
              <LockIcon className="h-10 w-10" />
              <h3 className="font-bold text-xl">このレッスンはロックされています</h3>
              <p className="text-sm text-white/70">
                続きを視聴するには、いずれかのプランへの加入が必要です。
              </p>
              <Link href="/plans">
                <Button className="mt-2">プランを選択する</Button>
              </Link>
            </div>
          ) : isHls(playbackUrl) ? (
            <HlsPlayer
              src={playbackUrl}
              className="h-full w-full"
              onRefreshSource={async () => {
                if (!canSignBunny(current?.provider, current?.providerId)) return null;
                async function once() {
                  const r = await fetch(`/api/stream/${current.providerId}`);
                  if (!r.ok) return null;
                  const j = await r.json();
                  return (j.url as string) || null;
                }
                for (let i = 0; i < 3; i++) {
                  try {
                    const u = await once();
                    if (u) return u;
                  } catch { }
                  await new Promise(res => setTimeout(res, 800 * (i + 1)));
                }
                if (typeof window !== 'undefined') {
                  console.warn('複数回の再試行後も署名付きURLの更新に失敗しました');
                }
                return null;
              }}
            />
          ) : isBunnyEmbed(playbackUrl) ? (
            <iframe src={playbackUrl} className="h-full w-full" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
          ) : (
            <video src={playbackUrl} controls className="h-full w-full" />
          )}
        </div>
        <div className="flex items-center gap-3 text-xs text-foreground/60">
          {signing ? <span>再生リンク取得中...</span> : null}
          {signError ? <span className="text-red-400">{signError}</span> : null}
        </div>
        <div>
          <h2 className="font-semibold text-lg break-all">{current.title}</h2>
          {current.lessonDescription ? (
            <p className="mt-2 text-sm text-foreground/70 whitespace-pre-line break-words">
              {linkify(current.lessonDescription)}
            </p>
          ) : null}
        </div>
        {currentLesson?.attachments && currentLesson.attachments.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-semibold mb-2">ダウンロード資料</h3>
            <ul className="space-y-2">
              {currentLesson.attachments.map((attachment) => (
                <li key={attachment.id}>
                  <a
                    href={attachment.url}
                    download={attachment.fileName}
                    className="text-sm text-blue-500 hover:underline"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {attachment.fileName}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <aside className="rounded border border-token divide-y divide-[var(--color-border)] bg-[color-mix(in_oklab,var(--color-surface)_85%,transparent)]">
        {hasStructuredNav && chapters ? (
          <>
            {chapters.map((chapter) => (
              <div key={chapter.id} className="divide-y divide-[var(--color-border)]">
                <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-foreground/60">
                  {chapter.title}
                </div>
                {(chapter.lessons.length > 0 ? chapter.lessons : [])
                  .map((lesson) => {
                    const video = lesson.videoId ? videosMap.get(lesson.videoId) : undefined;
                    if (!video) {
                      return (
                        <div
                          key={lesson.id}
                          className="px-4 py-3 text-xs text-foreground/50"
                        >
                          {lesson.title}
                          <span className="ml-2 inline-flex items-center rounded bg-black/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-foreground/40">
                            動画なし
                          </span>
                        </div>
                      );
                    }
                    const isCurrent = video.id === current.id;
                    const isLocked = video.locked ?? false;
                    return (
                      <div key={lesson.id}>
                        <button
                          onClick={() => setCurrentId(video.id)}
                          className={`w-full text-left px-4 py-3 text-sm transition ${isCurrent ? 'bg-white/5 ring-1 ring-[var(--color-accent)]' : 'hover:bg-white/5'}`}
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            {isLocked ? (
                              <LockIcon className="h-4 w-4 flex-shrink-0 text-[var(--color-fg-muted)]" />
                            ) : (
                              <PlayIcon className="h-4 w-4 flex-shrink-0 text-[var(--color-accent)]" />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="font-medium text-foreground">{lesson.title}</div>
                              {video.isFree || isLocked ? (
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-wide">
                                  {video.isFree ? (
                                    <span className="inline-flex items-center rounded bg-black/10 px-1.5 py-0.5 text-foreground/70 dark:bg-white/15">
                                      無料
                                    </span>
                                  ) : null}
                                  {isLocked ? (
                                    <span className="inline-flex items-center rounded bg-black/20 px-1.5 py-0.5 text-foreground/60">
                                      有料
                                    </span>
                                  ) : null}
                                </div>
                              ) : null}
                            </div>
                          </div>
                          {typeof video.objectivesTotal === 'number' && video.objectivesTotal > 0 ? (
                            <div className="ml-6 mt-1 text-xs text-foreground/60">
                              学習目標 {video.objectivesCompleted ?? 0}/{video.objectivesTotal}
                            </div>
                          ) : null}
                        </button>
                        {isCurrent && (
                          <div className="border-t border-token/50 bg-black/20 px-4 py-3 dark:bg-black/40">
                            <div className="mb-2 text-xs font-semibold text-foreground/60">
                              このレッスンの学習目標
                            </div>
                            <ObjectiveList
                              lessonId={lesson.id}
                              readOnly={isLocked}
                              onChange={onObjectivesChange}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                {chapter.lessons.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-foreground/50">この章にはまだレッスンがありません。</div>
                ) : null}
              </div>
            ))}
            {ungroupedVideos.length > 0 ? (
              <div className="divide-y divide-[var(--color-border)]">
                <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-foreground/60">
                  その他
                </div>
                {ungroupedVideos.map((video) => {
                  const isCurrent = video.id === current.id;
                  const isLocked = video.locked ?? false;
                  return (
                    <div key={video.id}>
                      <button
                        onClick={() => setCurrentId(video.id)}
                        className={`w-full text-left px-4 py-3 text-sm transition ${isCurrent ? 'bg-white/5 ring-1 ring-[var(--color-accent)]' : 'hover:bg-white/5'}`}
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          {isLocked ? (
                            <LockIcon className="h-4 w-4 flex-shrink-0 text-[var(--color-fg-muted)]" />
                          ) : (
                            <PlayIcon className="h-4 w-4 flex-shrink-0 text-[var(--color-accent)]" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="font-medium text-foreground">{video.title}</div>
                            {video.isFree || isLocked ? (
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-wide">
                                {video.isFree ? (
                                  <span className="inline-flex items-center rounded bg-black/10 px-1.5 py-0.5 text-foreground/70 dark:bg-white/15">
                                    無料
                                  </span>
                                ) : null}
                                {isLocked ? (
                                  <span className="inline-flex items-center rounded bg-black/20 px-1.5 py-0.5 text-foreground/60">
                                    有料
                                  </span>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        </div>
                        {typeof video.objectivesTotal === 'number' && video.objectivesTotal > 0 ? (
                          <div className="ml-6 mt-1 text-xs text-foreground/60">
                            学習目標 {video.objectivesCompleted ?? 0}/{video.objectivesTotal}
                          </div>
                        ) : null}
                      </button>
                      {isCurrent && video.lessonId && (
                        <div className="border-t border-token/50 bg-black/20 px-4 py-3 dark:bg-black/40">
                          <div className="mb-2 text-xs font-semibold text-foreground/60">
                            このレッスンの学習目標
                          </div>
                          <ObjectiveList
                            lessonId={video.lessonId}
                            readOnly={isLocked}
                            onChange={onObjectivesChange}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : null}
          </>
        ) : (
          videos.map((v) => {
            const isCurrent = v.id === current.id;
            const isLocked = v.locked ?? false;
            return (
              <div key={v.id}>
                <button
                  onClick={() => setCurrentId(v.id)}
                  className={`w-full text-left p-3 text-sm transition ${isCurrent ? 'bg-white/5 ring-1 ring-[var(--color-accent)]' : 'hover:bg-white/5'}`}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    {isLocked ? (
                      <LockIcon className="h-4 w-4 flex-shrink-0 text-[var(--color-fg-muted)]" />
                    ) : (
                      <PlayIcon className="h-4 w-4 flex-shrink-0 text-[var(--color-accent)]" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-foreground">{v.title}</div>
                      {v.isFree || isLocked ? (
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-wide">
                          {v.isFree ? (
                            <span className="inline-flex items-center rounded bg-black/10 px-1.5 py-0.5 text-foreground/70 dark:bg-white/15">
                              無料
                            </span>
                          ) : null}
                          {isLocked ? (
                            <span className="inline-flex items-center rounded bg-black/20 px-1.5 py-0.5 text-foreground/60">
                              有料
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  {typeof v.objectivesTotal === 'number' && v.objectivesTotal > 0 ? (
                    <div className="mt-1 text-xs text-foreground/60">
                      学習目標 {v.objectivesCompleted ?? 0}/{v.objectivesTotal}
                    </div>
                  ) : null}
                </button>
                {isCurrent && v.lessonId && (
                  <div className="border-t border-token/50 bg-black/20 px-4 py-3 dark:bg-black/40">
                    <div className="mb-2 text-xs font-semibold text-foreground/60">
                      このレッスンの学習目標
                    </div>
                    <ObjectiveList
                      lessonId={v.lessonId}
                      readOnly={isLocked}
                      onChange={onObjectivesChange}
                    />
                  </div>
                )}
              </div>
            );
          })
        )}
      </aside>
    </div>
  );
}
