'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { useCourseDetail } from '@/hooks/useCourseDetail';
import { useCourseAccess } from '@/hooks/useCourseAccess';
import { ObjectiveList } from '@/components/objective/objective-list';
import { LessonPlayer } from '@/components/lesson/lesson-player';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { cn, linkify } from '@/lib/utils';
import type { Chapter, Lesson, LearningObjective, LessonProgress } from '@/types/learning';

type LessonDetailProps = {
  courseId: string;
  lessonId: string;
};

function formatSeconds(value: number | null | undefined) {
  if (!value || !Number.isFinite(value)) return '-';
  const total = Math.max(0, Math.floor(value));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

const STATUS_LABEL: Record<LessonProgress['status'], string> = {
  not_started: '未開始',
  in_progress: '再生中',
  completed: '完了',
};

export function LessonDetail({ courseId, lessonId }: LessonDetailProps) {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useCourseDetail(courseId);
  const resolvedCourseId = data?.id ?? null;
  const { hasAccess, checkingAccess } = useCourseAccess(resolvedCourseId);
  const [progressOverride, setProgressOverride] = useState<LessonProgress | null>(null);
  const course = data ?? null;
  const chapters = useMemo(() => course?.chapters ?? [], [course]);
  const courseVideos = useMemo(() => course?.videos ?? [], [course]);

  const lessonsWithChapter = useMemo(
    () =>
      chapters.flatMap((chapter: Chapter) =>
        (chapter.lessons ?? []).map((lesson: Lesson) => ({
          ...lesson,
          chapterId: chapter.id,
          chapterTitle: chapter.title,
        })),
      ),
    [chapters],
  );

  const currentLesson = useMemo(
    () => lessonsWithChapter.find((item) => item.id === lessonId),
    [lessonsWithChapter, lessonId],
  );
  const currentLessonId = currentLesson?.id ?? null;

  const defaultProgress: LessonProgress = {
    status: 'not_started',
    lastPosition: 0,
    completedAt: null,
    updatedAt: null,
  };

  const lessonProgress = progressOverride ?? currentLesson?.progress ?? defaultProgress;

  const relatedVideo = useMemo(
    () => courseVideos.find((video) => video.lessonId === lessonId),
    [courseVideos, lessonId],
  );
  const allowPlayback = !!(
    hasAccess ||
    checkingAccess ||
    currentLesson?.isFree ||
    relatedVideo?.isFree
  );

  const lessonIndex = lessonsWithChapter.findIndex((item) => item.id === lessonId);
  const prevLesson = lessonIndex > 0 ? lessonsWithChapter[lessonIndex - 1] : null;
  const nextLesson =
    lessonIndex >= 0 && lessonIndex < lessonsWithChapter.length - 1 ? lessonsWithChapter[lessonIndex + 1] : null;

  const handleProgressChange = useCallback(
    (nextProgress: LessonProgress) => {
      if (!currentLessonId) return;
      setProgressOverride(nextProgress);
      queryClient.setQueryData(['course', courseId], (prev: any) => {
        if (!prev) return prev;
        const targetLessonId = currentLessonId;
        const nextChapters = Array.isArray(prev.chapters)
          ? prev.chapters.map((chapter: any) => ({
            ...chapter,
            lessons: Array.isArray(chapter.lessons)
              ? chapter.lessons.map((lesson: any) =>
                lesson.id === targetLessonId
                  ? {
                    ...lesson,
                    progress: nextProgress,
                  }
                  : lesson,
              )
              : chapter.lessons,
          }))
          : prev.chapters;

        const nextVideos = Array.isArray(prev.videos)
          ? prev.videos.map((video: any) =>
            video.lessonId === targetLessonId || video.lesson_id === targetLessonId
              ? { ...video, progress: nextProgress }
              : video,
          )
          : prev.videos;

        return { ...prev, chapters: nextChapters, videos: nextVideos };
      });
    },
    [courseId, currentLessonId, queryClient],
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-2/5" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="aspect-video w-full" />
      </div>
    );
  }

  if (isError || !course) {
    return (
      <div className="rounded border border-token bg-[var(--color-surface)] p-6 text-sm text-red-400">
        レッスン情報の取得に失敗しました。
        <div className="mt-2 text-xs text-foreground/60">{error instanceof Error ? error.message : String(error)}</div>
        <Button
          type="button"
          variant="secondary"
          className="mt-4"
          onClick={() => queryClient.invalidateQueries({ queryKey: ['course', courseId] })}
        >
          再読み込み
        </Button>
      </div>
    );
  }

  if (!currentLesson) {
    return (
      <div className="rounded border border-token bg-[var(--color-surface)] p-6 text-sm text-foreground/70">
        指定されたレッスンが見つかりません。
        <div className="mt-3">
          <Link className="text-[var(--color-accent)] underline" href={`/dashboard/courses/${encodeURIComponent(courseId)}`}>
            コース詳細に戻る
          </Link>
        </div>
      </div>
    );
  }

  const ObjectivesSection = () => (
    <section className="rounded border border-token bg-[var(--color-surface)] p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">学習目標</h2>
        <span className="text-xs text-foreground/60">
          {currentLesson.objectives?.filter((objective: LearningObjective) => objective.completed).length ?? 0}/{currentLesson.objectives?.length ?? 0}
        </span>
      </div>
      <div className="mt-3 text-xs text-foreground/60">
        {hasAccess
          ? 'チェックすると進捗に反映されます。'
          : checkingAccess
            ? '受講状況を確認しています...'
            : 'ログインすると目標の達成状況を保存できます。'}
      </div>
      <div className="mt-3">
        <ObjectiveList
          lessonId={currentLesson.id}
          readOnly={!hasAccess || checkingAccess}
          onChange={() => queryClient.invalidateQueries({ queryKey: ['course', courseId] })}
        />
      </div>
    </section>
  );

  return (
    <section className="space-y-6">
      <div className="text-xs text-foreground/60">
        <Link className="underline" href={`/dashboard/courses/${encodeURIComponent(courseId)}`}>
          コースへ戻る
        </Link>
        <span className="mx-1.5 text-foreground/40">/</span>
        {currentLesson.chapterTitle}
      </div>

      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="flex-1 min-w-0 space-y-6">
          <LessonPlayer
            lessonId={currentLesson.id}
            allowPlayback={allowPlayback}
            video={
              relatedVideo
                ? {
                  id: relatedVideo.id,
                  title: relatedVideo.title,
                  fileUrl: relatedVideo.fileUrl,
                  provider: relatedVideo.provider,
                  providerId: relatedVideo.providerId,
                  isFree: relatedVideo.isFree,
                }
                : undefined
            }
            fallbackUrl={currentLesson.contentUrl ?? null}
            initialProgress={lessonProgress}
            onProgressChange={handleProgressChange}
          />

          <div className="space-y-4 rounded border border-token bg-[var(--color-surface)] p-5">
            <div className="space-y-1">
              <h1 className="text-2xl font-semibold">{currentLesson.title}</h1>
              {currentLesson.duration ? (
                <div className="text-xs text-foreground/60">長さ: {formatSeconds(currentLesson.duration)}</div>
              ) : null}
            </div>
            {currentLesson.description ? (
              <div className="whitespace-pre-wrap text-sm text-foreground/80">{linkify(currentLesson.description)}</div>
            ) : (
              <p className="text-sm text-foreground/70">説明文はまだ登録されていません。</p>
            )}
            <div className="grid gap-3 rounded border border-dashed border-token/60 p-3 text-xs text-foreground/70 sm:grid-cols-3">
              <div>
                <div className="font-semibold text-foreground">進捗ステータス</div>
                <div>{STATUS_LABEL[lessonProgress.status]}</div>
              </div>
              <div>
                <div className="font-semibold text-foreground">最終位置</div>
                <div>{formatSeconds(lessonProgress.lastPosition)}</div>
              </div>
              <div>
                <div className="font-semibold text-foreground">更新日時</div>
                <div>
                  {lessonProgress.updatedAt
                    ? new Date(lessonProgress.updatedAt).toLocaleString()
                    : checkingAccess
                      ? '確認中...'
                      : '未保存'}
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Objectives: Visible on small screens, hidden on large */}
          <div className="lg:hidden">
            <ObjectivesSection />
          </div>

          <div className="flex items-center justify-between gap-3">
            {prevLesson ? (
              <Link
                href={`/dashboard/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(prevLesson.id)}`}
                className={cn(
                  'inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-medium transition-colors',
                  'text-[var(--color-fg)] hover:bg-white/5',
                )}
              >
                ← {prevLesson.title}
              </Link>
            ) : (
              <div />
            )}

            {nextLesson ? (
              <Link
                href={`/dashboard/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(nextLesson.id)}`}
                className={cn(
                  'inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-medium transition-colors',
                  'text-[var(--color-fg)] hover:bg-white/5',
                )}
              >
                {nextLesson.title} →
              </Link>
            ) : null}
          </div>
        </div>

        <aside className="w-full max-w-md space-y-5">
          {/* Desktop Objectives: Hidden on small screens, visible on large */}
          <div className="hidden lg:block">
            <ObjectivesSection />
          </div>

          <section className="rounded border border-token bg-[var(--color-surface)] p-4">
            <h2 className="text-lg font-semibold">レッスン一覧</h2>
            <div className="mt-3 space-y-3 text-sm">
              {chapters.map((chapter: Chapter) => (
                <div key={chapter.id} className="space-y-2">
                  <div className="font-semibold text-foreground">{chapter.title}</div>
                  <ul className="space-y-1">
                    {(chapter.lessons ?? []).map((lesson) => {
                      const lessonStatus: LessonProgress['status'] = lesson.progress?.status ?? 'not_started';
                      return (
                        <li key={lesson.id}>
                          <Link
                            href={`/dashboard/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lesson.id)}`}
                            className={`flex items-center justify-between rounded px-2 py-1 transition ${lesson.id === currentLesson.id
                                ? 'bg-[var(--color-accent)]/15 text-[var(--color-accent)]'
                                : 'hover:bg-white/5'
                              }`}
                          >
                            <span className="truncate">{lesson.title}</span>
                            <span className="text-xs text-foreground/60">{STATUS_LABEL[lessonStatus]}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </section>
  );
}
