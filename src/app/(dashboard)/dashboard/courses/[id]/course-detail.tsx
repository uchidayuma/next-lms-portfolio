'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import CoursePlayer, { type CourseVideo, type CourseChapterNav } from '@/components/video/course-player';
import { useCourseDetail } from '@/hooks/useCourseDetail';
import { useCourseAccess } from '@/hooks/useCourseAccess';
import { Skeleton } from '@/components/ui/skeleton';
import { ObjectiveList } from '@/components/objective/objective-list';
import { useQueryClient } from '@tanstack/react-query';
import type { Chapter, Lesson, LearningObjective } from '@/types/learning';

type CourseDetailProps = {
  courseId: string;
};

export function CourseDetail({ courseId }: CourseDetailProps) {
  const router = useRouter();
  const { data, isLoading, isError, error } = useCourseDetail(courseId);
  const queryClient = useQueryClient();
  const resolvedCourseId = data?.id ?? null;
  const { hasAccess, checkingAccess } = useCourseAccess(resolvedCourseId);

  const course = data ?? null;
  const chapters = useMemo(() => course?.chapters ?? [], [course]);

  const lessons = useMemo(
    () =>
      chapters.flatMap((chapter) =>
        (chapter.lessons || []).map((lesson: Lesson) => ({
          ...lesson,
          chapterTitle: chapter.title,
          objectives: lesson.objectives ?? [],
        })),
      ),
    [chapters],
  );

  const lessonsByVideoId = useMemo(() => {
    const map = new Map<string, (typeof lessons)[number]>();
    lessons.forEach((lesson) => {
      if (lesson.videoId) {
        map.set(lesson.videoId, lesson);
      }
    });
    return map;
  }, [lessons]);

  const courseVideos = useMemo(() => course?.videos ?? [], [course]);
  const allowLockedContent = hasAccess || checkingAccess;

  const playableVideos: CourseVideo[] = useMemo(
    () =>
      courseVideos
        .filter((video) => allowLockedContent || video.isFree)
        .map((video) => {
          const lesson = video.id ? lessonsByVideoId.get(video.id) : undefined;
          const objectives = lesson?.objectives ?? [];
          return {
            id: video.id,
            title: video.title,
            fileUrl: video.fileUrl,
            provider: video.provider,
            providerId: video.providerId,
            isFree: video.isFree,
            lessonId: lesson?.id ?? null,
            lessonDescription: lesson?.description ?? video.lessonDescription ?? null,
            objectivesTotal: objectives.length,
            objectivesCompleted: objectives.filter((objective: LearningObjective) => objective.completed).length,
            locked: false,
          };
        }),
    [courseVideos, allowLockedContent, lessonsByVideoId],
  );

  const [activeVideoId, setActiveVideoId] = useState<string | undefined>(() => playableVideos[0]?.id);
  const [activeLessonId, setActiveLessonId] = useState<string | undefined>(() => {
    const initialVideo = playableVideos[0];
    if (initialVideo?.lessonId) return initialVideo.lessonId;
    return lessons[0]?.id;
  });

  useEffect(() => {
    if (playableVideos.length === 0) {
      setActiveVideoId(undefined);
      return;
    }
    setActiveVideoId((current) => {
      if (current && playableVideos.some((video) => video.id === current)) {
        return current;
      }
      return playableVideos[0]?.id;
    });
  }, [playableVideos]);

  useEffect(() => {
    if (!activeVideoId) return;
    const lesson = lessonsByVideoId.get(activeVideoId);
    if (lesson?.id) {
      setActiveLessonId((current) => (current === lesson.id ? current : lesson.id));
    }
  }, [activeVideoId, lessonsByVideoId]);

  useEffect(() => {
    if (lessons.length === 0) {
      setActiveLessonId(undefined);
      return;
    }
    if (activeLessonId && lessons.some((lesson) => lesson.id === activeLessonId)) {
      return;
    }
    const first = lessons[0];
    setActiveLessonId(first.id);
    if (first.videoId) {
      setActiveVideoId(first.videoId);
    }
  }, [lessons, activeLessonId]);

  const lessonOptions = useMemo(
    () =>
      lessons
        .filter((lesson) => lesson.videoId)
        .map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          chapterTitle: lesson.chapterTitle,
          videoId: lesson.videoId!,
          isFree: lesson.isFree ?? false,
          objectives: lesson.objectives ?? [],
        })),
    [lessons],
  );

  const chaptersWithLessons = useMemo<CourseChapterNav[]>(() => {
    return chapters.map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      description: chapter.description,
      lessons: (chapter.lessons ?? []).map((lesson: Lesson) => ({
        id: lesson.id,
        title: lesson.title,
        videoId: lesson.videoId,
        isFree: lesson.isFree ?? false,
      })),
    }));
  }, [chapters]);

  const courseObjectiveStats = course?.objectiveStats ?? { total: 0, completed: 0 };
  const overallProgress =
    courseObjectiveStats.total > 0 ? courseObjectiveStats.completed / courseObjectiveStats.total : 0;

  const activeLesson = activeLessonId ? lessons.find((lesson) => lesson.id === activeLessonId) : undefined;
  const activeLessonObjectives = activeLesson?.objectives ?? [];
  const activeLessonCompleted = activeLessonObjectives.filter((objective: LearningObjective) => objective.completed).length;

  function handleVideoChange(video: CourseVideo) {
    setActiveVideoId(video.id);
    if (video.lessonId) {
      setActiveLessonId(video.lessonId);
    } else {
      const relatedLesson = lessonsByVideoId.get(video.id);
      if (relatedLesson) setActiveLessonId(relatedLesson.id);
    }
  }

  function handleLessonSelect(lessonId: string) {
    setActiveLessonId(lessonId);
    const lesson = lessons.find((item) => item.id === lessonId);
    if (lesson?.videoId) {
      setActiveVideoId(lesson.videoId);
    }
  }

  function handleObjectivesUpdated() {
    queryClient.invalidateQueries({ queryKey: ['course', courseId] });
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="aspect-video w-full" />
      </div>
    );
  }

  if (isError || !course) {
    return (
      <div className="rounded border border-token bg-[var(--color-surface)] p-6 text-sm text-red-400">
        コースの読み込みに失敗しました。
        <div className="mt-2 text-xs text-foreground/60">{error instanceof Error ? error.message : String(error)}</div>
        <button
          type="button"
          className="mt-4 inline-flex items-center gap-2 rounded bg-[var(--color-accent)] px-3 py-1.5 text-xs font-medium text-white"
          onClick={() => router.refresh()}
        >
          再読み込み
        </button>
      </div>
    );
  }

  const ObjectivesSection = () => (
    <section className="space-y-3 rounded border border-token bg-[var(--color-surface)] p-4 text-sm">
      <div className="space-y-2">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold">学習目標</h2>
          <span className="text-xs text-foreground/60">
            {activeLessonCompleted}/{activeLessonObjectives.length}
          </span>
        </div>
        {lessonOptions.length > 1 ? (
          <div className="space-y-1 text-xs text-foreground/60">
            <label htmlFor="objective-lesson-select-mobile" className="font-medium text-foreground">
              レッスンを選択
            </label>
            <select
              id="objective-lesson-select-mobile"
              value={activeLessonId}
              onChange={(event) => handleLessonSelect(event.target.value)}
              className="w-full rounded border border-token bg-[var(--color-surface)] px-2 py-1 text-sm"
            >
              {lessonOptions.map((lesson) => (
                <option key={lesson.id} value={lesson.id}>
                  {lesson.title} {lesson.isFree ? '(無料)' : ''}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        {activeLesson ? (
          <div className="text-xs text-foreground/60">
            現在: {activeLesson.chapterTitle ? `${activeLesson.chapterTitle} / ` : ''}
            {activeLesson.title}
          </div>
        ) : null}
      </div>
      <ObjectiveList
        lessonId={activeLessonId!}
        readOnly={!hasAccess || checkingAccess}
        onChange={handleObjectivesUpdated}
      />
      {checkingAccess ? <p className="text-xs text-foreground/60">受講状況を確認しています...</p> : null}
    </section>
  );

  return (
    <section className="space-y-8">
      <header className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-3xl font-semibold">{course.title}</h1>
          <span className="text-xs text-foreground/60">
            {course.videos?.length ?? 0} 本の動画 / 章 {course.chapters?.length ?? 0} 件
          </span>
        </div>
        {course.description ? (
          <p className="text-sm text-foreground/70">{course.description}</p>
        ) : (
          <p className="text-sm text-foreground/60">説明文はまだ登録されていません。</p>
        )}
        {!hasAccess && !checkingAccess ? (
          <div className="rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_90%,transparent)] p-4 text-xs text-foreground/80">
            このコースは有料コンテンツを含みます。無料公開レッスンは上部の動画リストから視聴できます。
          </div>
        ) : null}
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
        <div className="space-y-6">
          <CoursePlayer
            videos={playableVideos}
            initialId={playableVideos[0]?.id}
            activeVideoId={activeVideoId}
            onVideoChange={handleVideoChange}
            chapters={chaptersWithLessons}
            onObjectivesChange={handleObjectivesUpdated}
          />

          {/* Mobile Objectives: Visible on small screens, hidden on large */}
          {lessonOptions.length > 0 && activeLessonId ? (
            <div className="lg:hidden">
              <ObjectivesSection />
            </div>
          ) : null}

          <section className="space-y-4 rounded border border-token bg-[var(--color-surface)] p-5">
            <h2 className="text-lg font-semibold">章・レッスン構成</h2>
            {chapters.length > 0 ? (
              <div className="space-y-5">
                {chapters.map((chapter: Chapter) => {
                  const chapterLessons = chapter.lessons ?? [];
                  return (
                    <div key={chapter.id} className="space-y-3 rounded border border-token/60 p-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="text-sm font-semibold">{chapter.title}</div>
                          {chapter.description ? (
                            <p className="mt-1 text-xs text-foreground/70 whitespace-pre-wrap">
                              {chapter.description}
                            </p>
                          ) : null}
                        </div>
                        <span className="text-xs text-foreground/60">{chapterLessons.length} lessons</span>
                      </div>
                      {chapterLessons.length > 0 ? (
                        <ul className="space-y-2 text-sm">
                          {chapterLessons.map((lesson) => (
                            <li
                              key={lesson.id}
                              className="flex flex-col gap-3 rounded border border-token/40 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="space-y-1">
                                <div className="font-medium text-foreground">{lesson.title}</div>
                                <div className="text-xs text-foreground/60">
                                  学習目標 {lesson.objectives?.filter((obj) => obj.completed).length ?? 0}/
                                  {lesson.objectives?.length ?? 0}
                                </div>
                              </div>
                              <button
                                type="button"
                                className="text-xs text-[var(--color-accent)] underline-offset-2 hover:underline sm:shrink-0"
                                onClick={() => {
                                  setActiveLessonId(lesson.id);
                                  if (lesson.videoId) {
                                    setActiveVideoId(lesson.videoId);
                                  }
                                }}
                              >
                                表示
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 text-xs text-foreground/60">この章にはまだレッスンが追加されていません。</p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <section className="rounded border border-dashed border-token p-6 text-sm text-foreground/70">
                レッスン構成は現在準備中です。
              </section>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded border border-token bg-[var(--color-surface)] p-4">
            <h2 className="text-lg font-semibold">コース情報</h2>
            <dl className="mt-3 space-y-2 text-sm text-foreground/70">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-foreground/70">動画数</dt>
                <dd className="text-sm text-foreground/80 sm:text-right">{course.videos?.length ?? 0} 本</dd>
              </div>
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-foreground/70">作成日</dt>
                <dd className="text-sm text-foreground/80 sm:text-right">{course.createdAt ? new Date(course.createdAt).toLocaleDateString() : '-'}</dd>
              </div>
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-foreground/70">更新日</dt>
                <dd className="text-sm text-foreground/80 sm:text-right">{course.updatedAt ? new Date(course.updatedAt).toLocaleDateString() : '-'}</dd>
              </div>
            </dl>
          </section>

          {courseObjectiveStats.total > 0 ? (
            <section className="rounded border border-token bg-[var(--color-surface)] p-4 text-sm">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-semibold">全体の学習目標</h2>
                <span className="text-xs text-foreground/60">
                  {courseObjectiveStats.completed}/{courseObjectiveStats.total}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/20 dark:bg-white/20">
                <div
                  className="h-full rounded-full bg-[var(--color-accent)] transition-all duration-300"
                  style={{ width: `${Math.round(overallProgress * 100)}%` }}
                />
              </div>
              <div className="mt-1 text-xs text-foreground/60">
                達成率 {Math.round(overallProgress * 100)}%
              </div>
            </section>
          ) : null}

          {!hasAccess ? (
            <section className="rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] p-4 text-sm">
              <div className="font-semibold">フルアクセスを取得</div>
              <p className="mt-2 text-foreground/70">
                コースを購入すると、すべてのレッスンと資料を無制限に閲覧できます。
              </p>
              <a
                href={`/catalog/${encodeURIComponent(course.slug || course.id)}`}
                className="mt-3 inline-flex w-full items-center justify-center rounded bg-[var(--color-accent)] px-3 py-1.5 text-xs font-medium text-white sm:w-auto"
              >
                購入ページへ移動
              </a>
            </section>
          ) : null}

          {/* Desktop Objectives: Hidden on small screens, visible on large */}
          {lessonOptions.length > 0 && activeLessonId ? (
            <div className="hidden lg:block">
              <ObjectivesSection />
            </div>
          ) : (
            <section className="rounded border border-dashed border-token p-4 text-sm text-foreground/70">
              学習目標は現在表示できるレッスンがありません。
            </section>
          )}
        </aside>
      </div>
    </section>
  );
}
