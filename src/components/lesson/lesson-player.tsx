'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import HlsPlayer from '@/components/video/hls-player';
import { LessonProgress } from '@/types/learning';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import LockIcon from '@/components/icons/lock';

type LessonVideoSource = {
  id: string;
  title: string;
  fileUrl: string;
  provider?: string;
  providerId?: string | null;
  isFree?: boolean;
};

type LessonPlayerProps = {
  lessonId: string;
  allowPlayback: boolean;
  video?: LessonVideoSource | null;
  fallbackUrl?: string | null;
  initialProgress?: LessonProgress;
  onProgressChange?: (progress: LessonProgress) => void;
};

const SYNC_INTERVAL_MS = 10_000;

function isHls(url: string) {
  return /\.m3u8(\?|$)/.test(url);
}

function isBunnyEmbed(url: string) {
  return /iframe\.mediadelivery\.net\//.test(url);
}

const BUNNY_ID_REGEX = /^[a-zA-Z0-9-]+$/;

function toLessonProgress(value: any): LessonProgress {
  return {
    status: (value?.status as LessonProgress['status']) ?? 'not_started',
    lastPosition:
      typeof value?.lastPosition === 'number'
        ? value.lastPosition
        : typeof value?.last_position === 'number'
          ? value.last_position
          : Number(value?.last_position ?? value?.lastPosition ?? 0) || 0,
    completedAt: (value?.completedAt ?? value?.completed_at ?? null) as string | null,
    updatedAt: (value?.updatedAt ?? value?.updated_at ?? null) as string | null,
  };
}

export function LessonPlayer({
  lessonId,
  allowPlayback,
  video,
  fallbackUrl,
  initialProgress,
  onProgressChange,
}: LessonPlayerProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);
  const [signError, setSignError] = useState<string | null>(null);
  const [lockedMessage, setLockedMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const lastSyncAtRef = useRef(0);
  const lastSyncedPositionRef = useRef(initialProgress?.lastPosition ?? 0);
  const resumePositionRef = useRef(initialProgress?.lastPosition ?? 0);
  const appliedResumeRef = useRef(false);
  const durationRef = useRef<number | null>(null);
  const currentTimeRef = useRef(0);
  const inFlightRef = useRef(false);

  const playbackUrl = useMemo(() => {
    if (signedUrl) return signedUrl;
    if (video?.provider === 'bunny') {
      const providerId = video.providerId;
      const shouldSign =
        typeof providerId === 'string' &&
        providerId.length > 0 &&
        BUNNY_ID_REGEX.test(providerId) &&
        !providerId.toLowerCase().startsWith('http');
      if (shouldSign) {
        if (signError && video?.fileUrl) {
          return video.fileUrl;
        }
        return null;
      }
      if (video?.fileUrl) return video.fileUrl;
    }
    if (video?.fileUrl) return video.fileUrl;
    return fallbackUrl ?? '';
  }, [video?.provider, video?.providerId, video?.fileUrl, fallbackUrl, signedUrl, signError]);

  // Reset signed URL when video source changes
  useEffect(() => {
    setSignedUrl(null);
    setSignError(null);
    setLockedMessage(null);
    resumePositionRef.current = initialProgress?.lastPosition ?? 0;
    appliedResumeRef.current = false;
    lastSyncedPositionRef.current = initialProgress?.lastPosition ?? 0;
    lastSyncAtRef.current = 0;
  }, [video?.id, lessonId, initialProgress?.lastPosition]);

  // Retrieve signed playback URL for Bunny videos
  useEffect(() => {
    let cancelled = false;
    if (!video) {
      return;
    }
    const providerId = video.providerId;
    const canSign =
      video.provider === 'bunny' &&
      typeof providerId === 'string' &&
      providerId.length > 0 &&
      BUNNY_ID_REGEX.test(providerId) &&
      !providerId.toLowerCase().startsWith('http');
    if (!canSign) {
      return;
    }
    async function getSignedUrl(attempts = 3, delay = 800): Promise<void> {
      setSigning(true);
      setSignError(null);
      try {
        if (!video) {
          setSigning(false);
          return;
        }
        if (!providerId) {
          setSigning(false);
          return;
        }
        const res = await fetch(`/api/stream/${encodeURIComponent(providerId)}`);
        if (res.status === 401 || res.status === 403) {
          if (!cancelled) {
            setLockedMessage('続きを見るにはご購入ください。');
            setSignError(null);
            setSigning(false);
          }
          return;
        }
        if (!res.ok) throw new Error('failed');
        const json = await res.json();
        if (!cancelled) {
          setSignedUrl(json.url ?? null);
          setSigning(false);
        }
      } catch (err) {
        if (attempts > 1) {
          await new Promise((resolve) => setTimeout(resolve, delay));
          if (!cancelled) {
            return getSignedUrl(attempts - 1, Math.min(delay * 2, 3000));
          }
        } else if (!cancelled) {
          if (video?.fileUrl) {
            setSignError(null);
          } else {
            setSignError('再生リンクの取得に失敗しました。時間をおいて再試行してください。');
          }
          setSigning(false);
        }
        if (process.env.NODE_ENV !== 'production') {
          console.warn('Failed to sign Bunny URL', err);
        }
      }
    }
    getSignedUrl();
    return () => {
      cancelled = true;
    };
  }, [video]);

  const sendProgress = useCallback(
    async (payload: { lastPosition: number; duration?: number | null; completed?: boolean; status?: LessonProgress['status'] }) => {
      if (!allowPlayback) return;
      if (inFlightRef.current) return;
      inFlightRef.current = true;

      const body = {
        lastPosition: payload.lastPosition,
        duration: payload.duration ?? undefined,
        completed: payload.completed ?? undefined,
        status: payload.status,
      };

      try {
        setSyncError(null);
        setIsSyncing(true);
        const res = await fetch(`/api/lessons/${encodeURIComponent(lessonId)}/progress`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          if (res.status === 401) {
            setSyncError('ログインすると進捗が保存されます。');
            setIsSyncing(false);
            return;
          }
          const text = await res.text();
          throw new Error(text || 'progress update failed');
        }

        const json = await res.json();
        const next = toLessonProgress(json?.progress ?? body);
        lastSyncedPositionRef.current = next.lastPosition ?? body.lastPosition;
        lastSyncAtRef.current = Date.now();
        setIsSyncing(false);
        if (onProgressChange) {
          onProgressChange(next);
        }
      } catch (err) {
        if (process.env.NODE_ENV !== 'production') {
          console.warn('Failed to persist lesson progress', err);
        }
        setSyncError('進捗の保存に失敗しました。接続状況を確認してください。');
        setIsSyncing(false);
      } finally {
        inFlightRef.current = false;
      }
    },
    [allowPlayback, lessonId, onProgressChange],
  );

  const maybeSync = useCallback(
    (currentTime: number, duration?: number | null, opts?: { force?: boolean; completed?: boolean; status?: LessonProgress['status'] }) => {
      if (!allowPlayback) return;
      const now = Date.now();
      const diff = Math.abs(currentTime - lastSyncedPositionRef.current);
      if (!opts?.force) {
        if (now - lastSyncAtRef.current < SYNC_INTERVAL_MS) return;
        if (diff < 5) return;
      }
      lastSyncAtRef.current = now;
      lastSyncedPositionRef.current = currentTime;
      sendProgress({
        lastPosition: currentTime,
        duration,
        completed: opts?.completed,
        status: opts?.status,
      });
    },
    [allowPlayback, sendProgress],
  );

  const handleLoadedMetadata = useCallback((event: SyntheticEvent<HTMLVideoElement>) => {
    const videoEl = event.currentTarget;
    durationRef.current = Number.isFinite(videoEl.duration) ? videoEl.duration : null;
    currentTimeRef.current = videoEl.currentTime ?? 0;
    if (!appliedResumeRef.current && resumePositionRef.current > 1 && durationRef.current) {
      const resumeAt = Math.min(resumePositionRef.current, durationRef.current - 1);
      try {
        videoEl.currentTime = resumeAt;
      } catch {
        /* ignore seek errors */
      }
    }
    appliedResumeRef.current = true;
  }, []);

  const handleTimeUpdate = useCallback((event: SyntheticEvent<HTMLVideoElement>) => {
    const videoEl = event.currentTarget;
    currentTimeRef.current = videoEl.currentTime ?? 0;
    maybeSync(videoEl.currentTime ?? 0, videoEl.duration ?? null);
  }, [maybeSync]);

  const handlePause = useCallback((event: SyntheticEvent<HTMLVideoElement>) => {
    const videoEl = event.currentTarget;
    currentTimeRef.current = videoEl.currentTime ?? 0;
    maybeSync(videoEl.currentTime ?? 0, videoEl.duration ?? null, { force: true });
  }, [maybeSync]);

  const handleEnded = useCallback((event: SyntheticEvent<HTMLVideoElement>) => {
    const videoEl = event.currentTarget;
    currentTimeRef.current = videoEl.duration ?? videoEl.currentTime ?? 0;
    maybeSync(videoEl.duration ?? videoEl.currentTime ?? 0, videoEl.duration ?? null, {
      force: true,
      completed: true,
      status: 'completed',
    });
  }, [maybeSync]);

  const handleMarkCompleted = useCallback(() => {
    const position = durationRef.current ?? currentTimeRef.current ?? lastSyncedPositionRef.current;
    maybeSync(position || 0, durationRef.current ?? null, {
      force: true,
      completed: true,
      status: 'completed',
    });
  }, [maybeSync]);

  if (!video && !fallbackUrl) {
    return (
      <div className="rounded border border-dashed border-token p-6 text-sm text-foreground/70">
        このレッスンには動画がまだ設定されていません。
      </div>
    );
  }

  if (lockedMessage) {
    return (
      <div className="rounded border border-token bg-[var(--color-surface)] p-6 text-sm text-foreground/70">
        <div className="flex items-center gap-3">
          <LockIcon className="h-5 w-5 text-foreground/50" />
          <span>{lockedMessage}</span>
        </div>
      </div>
    );
  }

  if (!allowPlayback && !(video?.isFree)) {
    return (
      <div className="rounded border border-token bg-[var(--color-surface)] p-6 text-sm text-foreground/70">
        このレッスンは受講者のみが閲覧できます。コースを購入すると視聴しながら進捗を保存できます。
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className={cn(
        'relative aspect-video w-full overflow-hidden rounded bg-black/80',
        signing ? 'opacity-80' : '',
      )}>
        {playbackUrl ? (
          isHls(playbackUrl) ? (
            <HlsPlayer
              src={playbackUrl}
              className="h-full w-full"
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleTimeUpdate}
              onPause={handlePause}
              onEnded={handleEnded}
            />
          ) : isBunnyEmbed(playbackUrl) ? (
            <iframe
              src={playbackUrl}
              className="h-full w-full"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <video
              src={playbackUrl}
              controls
              className="h-full w-full"
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleTimeUpdate}
              onPause={handlePause}
              onEnded={handleEnded}
            />
          )
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-white/60">
            再生リンクを準備しています...
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground/60">
        <div className="space-x-2">
          {signing ? <span>再生リンク取得中...</span> : null}
          {isSyncing ? <span>進捗を保存中...</span> : null}
          {syncError ? <span className="text-red-400">{syncError}</span> : null}
          {signError ? <span className="text-red-400">{signError}</span> : null}
        </div>
        <Button variant="secondary" onClick={handleMarkCompleted} disabled={isSyncing}>
          視聴済みにする
        </Button>
      </div>
    </div>
  );
}
