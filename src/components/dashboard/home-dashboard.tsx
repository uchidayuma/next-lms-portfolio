'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import CoursePlayer, { type CourseVideo } from '@/components/video/course-player';
import { ObjectiveList } from '@/components/objective/objective-list';
import { LevelDisplay } from '@/components/gamification/level-display';
import { Button } from '@/components/ui/button';
import { fetchCourseDetail } from '@/hooks/useCourseDetail';

type EnrollmentSummary = {
  id: string;
  slug?: string;
  title: string;
  description?: string | null;
};

type LessonSummary = {
  id: string;
  title: string;
  chapterTitle?: string;
  isFree?: boolean;
  videoId?: string | null;
  objectives: Array<{
    id: string;
    title: string;
    description?: string | null;
    orderIndex?: number;
    completed?: boolean;
  }>;
};

type ObjectiveStats = {
  total: number;
  completed: number;
};

type NextCourseSummary = {
  id: string;
  slug: string;
  title: string;
  videos: CourseVideo[];
  lessons: LessonSummary[];
  objectiveStats: ObjectiveStats;
};

type HomeDashboardProps = {
  userEmail: string;
  enrollments: EnrollmentSummary[];
  nextCourse: NextCourseSummary | null;
};

function mapCourseDetail(detail: Awaited<ReturnType<typeof fetchCourseDetail>> | null): NextCourseSummary | null {
  if (!detail) return null;
  const lessons: LessonSummary[] = (detail.chapters ?? []).flatMap((chapter) =>
    (chapter.lessons ?? []).map((lesson: any) => ({
      id: lesson.id,
      title: lesson.title,
      chapterTitle: chapter.title,
      isFree: lesson.isFree ?? false,
      videoId: lesson.videoId ?? null,
      objectives: lesson.objectives ?? [],
    })),
  );
  const videos: CourseVideo[] = (detail.videos ?? []).map((video) => ({
    ...video,
    objectivesTotal: video.objectivesTotal ?? lessons.find((lesson) => lesson.videoId === video.id)?.objectives.length ?? 0,
    objectivesCompleted:
      video.objectivesCompleted ?? lessons.find((lesson) => lesson.videoId === video.id)?.objectives.filter((objective) => objective.completed).length ?? 0,
  }));
  return {
    id: detail.id,
    slug: detail.slug,
    title: detail.title,
    videos,
    lessons,
    objectiveStats: detail.objectiveStats ?? { total: 0, completed: 0 },
  };
}

export default function HomeDashboard({ userEmail, enrollments, nextCourse }: HomeDashboardProps) {
  const queryClient = useQueryClient();
  const [courseSummary, setCourseSummary] = useState<NextCourseSummary | null>(nextCourse);
  const [videos, setVideos] = useState<CourseVideo[]>(nextCourse?.videos ?? []);
  const [lessons, setLessons] = useState<LessonSummary[]>(nextCourse?.lessons ?? []);
  const [objectiveStats, setObjectiveStats] = useState<ObjectiveStats>(nextCourse?.objectiveStats ?? { total: 0, completed: 0 });
  const [activeVideoId, setActiveVideoId] = useState<string | undefined>(nextCourse?.videos[0]?.id);
  const [activeLessonId, setActiveLessonId] = useState<string | undefined>(nextCourse?.videos[0]?.lessonId ?? nextCourse?.lessons[0]?.id);
  const [isRefreshing, startTransition] = useTransition();

  useEffect(() => {
    setCourseSummary(nextCourse);
    setVideos(nextCourse?.videos ?? []);
    setLessons(nextCourse?.lessons ?? []);
    setObjectiveStats(nextCourse?.objectiveStats ?? { total: 0, completed: 0 });
    setActiveVideoId(nextCourse?.videos[0]?.id);
    setActiveLessonId(nextCourse?.videos[0]?.lessonId ?? nextCourse?.lessons[0]?.id);
  }, [nextCourse]);

  const lessonByVideoId = useMemo(() => {
    const map = new Map<string, LessonSummary>();
    lessons.forEach((lesson) => {
      if (lesson.videoId) {
        map.set(lesson.videoId, lesson);
      }
    });
    return map;
  }, [lessons]);

  const activeLesson = activeLessonId ? lessons.find((lesson) => lesson.id === activeLessonId) : undefined;
  const activeObjectives = activeLesson?.objectives ?? [];
  const activeObjectivesCompleted = activeObjectives.filter((objective) => objective.completed).length;
  const overallProgress = objectiveStats.total > 0 ? objectiveStats.completed / objectiveStats.total : 0;

  const handleVideoChange = (video: CourseVideo) => {
    setActiveVideoId(video.id);
    if (video.lessonId) {
      setActiveLessonId(video.lessonId);
    } else {
      const relatedLesson = lessonByVideoId.get(video.id);
      if (relatedLesson) setActiveLessonId(relatedLesson.id);
    }
  };

  const handleLessonSelect = (lessonId: string) => {
    setActiveLessonId(lessonId);
    const lesson = lessons.find((item) => item.id === lessonId);
    if (lesson?.videoId) {
      setActiveVideoId(lesson.videoId);
    }
  };

  const handleObjectivesUpdated = () => {
    if (!courseSummary) return;
    queryClient.invalidateQueries({ queryKey: ['course', courseSummary.slug] });
    startTransition(async () => {
      try {
        const updated = await fetchCourseDetail(courseSummary.slug);
        const mapped = mapCourseDetail(updated);
        if (!mapped) return;
        setCourseSummary(mapped);
        setVideos(mapped.videos);
        setLessons(mapped.lessons);
        setObjectiveStats(mapped.objectiveStats);
        if (mapped.videos.length > 0) {
          setActiveVideoId((current) => current && mapped.videos.some((video) => video.id === current) ? current : mapped.videos[0]?.id);
        }
        if (mapped.lessons.length > 0) {
          setActiveLessonId((current) => current && mapped.lessons.some((lesson) => lesson.id === current) ? current : mapped.lessons[0]?.id);
        }
      } catch (error) {
        console.warn('Failed to refresh course detail', error);
      }
    });
  };

  return (
    <section className="space-y-10 py-8 sm:py-10">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight">こんにちは、{userEmail}</h1>
        <p className="text-sm text-foreground/70">学習の進捗をチェックし、次のレッスンに進みましょう。</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <section className="space-y-4 rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_90%,transparent)] p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold">次に進むレッスン</h2>
                <p className="text-xs text-foreground/60">
                  {courseSummary ? courseSummary.title : '受講中のコースを開始しましょう。'}
                </p>
              </div>
            </div>

            {videos.length > 0 ? (
              <CoursePlayer
                videos={videos}
                initialId={videos[0]?.id}
                activeVideoId={activeVideoId}
                onVideoChange={handleVideoChange}
              />
            ) : (
              <div className="rounded border border-dashed border-token p-6 text-sm text-foreground/70">
                まだ視聴可能な動画がありません。コースを受講して学習を始めましょう。
              </div>
            )}

            {courseSummary && activeLessonId ? (
              <div className="space-y-3 rounded border border-token bg-[var(--color-surface)] p-4 text-sm">
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <div className="text-foreground font-medium">
                    {activeLesson ? (
                      <span>
                        {activeLesson.chapterTitle ? `${activeLesson.chapterTitle} / ` : ''}
                        {activeLesson.title}
                      </span>
                    ) : (
                      <span>学習目標</span>
                    )}
                  </div>
                  <div className="text-xs text-foreground/60">
                    {activeObjectivesCompleted}/{activeObjectives.length}
                  </div>
                </div>

                {lessons.length > 1 ? (
                  <div className="space-y-1 text-xs text-foreground/60">
                    <label htmlFor="dashboard-lesson-select" className="font-medium text-foreground">
                      レッスンを選択
                    </label>
                    <select
                      id="dashboard-lesson-select"
                      value={activeLessonId}
                      onChange={(event) => handleLessonSelect(event.target.value)}
                      className="w-full rounded border border-token bg-[var(--color-surface)] px-2 py-1 text-sm"
                    >
                      {lessons.map((lesson) => (
                        <option key={lesson.id} value={lesson.id}>
                          {lesson.title} {lesson.isFree ? '(無料)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <ObjectiveList
                  lessonId={activeLessonId}
                  readOnly={false}
                  onChange={handleObjectivesUpdated}
                />
                {isRefreshing ? <p className="text-xs text-foreground/60">更新中...</p> : null}
              </div>
            ) : null}
          </section>

          <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-xl font-semibold">最近の受講</h2>
              <Button asChild variant="ghost" size="sm">
                <Link href="/catalog" className="w-full text-center sm:w-auto">
                  他のコースを見る
                </Link>
              </Button>
            </div>
            {enrollments.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {enrollments.map((course) => (
                  <Link
                    key={course.id}
                    href={`/dashboard/courses/${encodeURIComponent(course.slug || course.id)}`}
                    className="rounded border border-token bg-[var(--color-surface)] p-4 hover:bg-white/5 transition"
                  >
                    <div className="font-semibold">{course.title}</div>
                    {course.description ? (
                      <p className="mt-2 line-clamp-2 text-sm text-foreground/70">{course.description}</p>
                    ) : null}
                    <div className="mt-3 text-xs text-foreground/60">コースへ移動 →</div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded border border-dashed border-token p-6 text-sm text-foreground/70">
                まだ受講を開始していません。<Link className="ml-1 underline" href="/catalog">コース一覧</Link> から始めましょう。
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded border border-token bg-[var(--color-surface)] p-4">
            <h2 className="text-lg font-semibold">アカウント概要</h2>
            <dl className="mt-3 space-y-2 text-sm text-foreground/70">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-foreground/70">メールアドレス</dt>
                <dd className="break-words text-sm text-foreground/80 sm:text-right">{userEmail}</dd>
              </div>
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-foreground/70">受講コース</dt>
                <dd className="text-sm text-foreground/80 sm:text-right">{enrollments.length} 件</dd>
              </div>
            </dl>
          </section>

          <section>
            <LevelDisplay />
          </section>

          {objectiveStats.total > 0 ? (
            <section className="rounded border border-token bg-[var(--color-surface)] p-4 text-sm">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-semibold">全体の学習目標</h2>
                <span className="text-xs text-foreground/60">
                  {objectiveStats.completed}/{objectiveStats.total}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/20 dark:bg-white/20">
                <div
                  className="h-full rounded-full bg-[var(--color-accent)] transition-all duration-300"
                  style={{ width: `${Math.round(overallProgress * 100)}%` }}
                />
              </div>
              <div className="mt-1 text-xs text-foreground/60">達成率 {Math.round(overallProgress * 100)}%</div>
            </section>
          ) : null}

          <section className="rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] p-4 text-sm">
            <div className="font-semibold">コミュニティを活用しましょう</div>
            <p className="mt-2 text-foreground/70">
              コース受講者同士で質問・ディスカッションができるコミュニティ機能がまもなく公開予定です。
            </p>
            <Button asChild size="sm" className="mt-3 w-full sm:w-auto">
              <Link href="/catalog" className="w-full text-center sm:w-auto">公開中のコースを見る</Link>
            </Button>
          </section>
        </aside>
      </div>
    </section >
  );
}
