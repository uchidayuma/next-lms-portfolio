'use client';

import { useCourses } from '@/hooks/useCourses';
import { CourseCard, CourseSummary } from './course-card';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';

interface CourseListProps {
  emptyMessage?: string;
  enableCreateLink?: boolean;
}

function toSummary(course: any): CourseSummary {
  const videos = Array.isArray(course.videos) ? course.videos : [];
  return {
    id: course.id,
    slug: course.slug,
    title: course.title,
    description: course.description,
    videosCount: videos.length,
    freeVideosCount: videos.filter((v: any) => v?.isFree || v?.is_free).length,
    href: `/catalog/${encodeURIComponent(course.slug || course.id)}`,
  };
}

export function CourseList({ emptyMessage = 'まだコースがありません。', enableCreateLink = false }: CourseListProps) {
  const { data, isLoading, isError, error, refetch, isFetching } = useCourses();

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Skeleton key={idx} className="h-40" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-3 rounded-md border border-token bg-[var(--color-surface)] p-4 text-sm">
        <p className="font-medium text-red-400">コースを読み込めませんでした。</p>
        <p className="text-foreground/70">{error instanceof Error ? error.message : String(error)}</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 rounded bg-[var(--color-accent)] px-3 py-1.5 text-xs font-medium text-white"
        >
          {isFetching ? '再読込中…' : '再読み込み'}
        </button>
      </div>
    );
  }

  const courses = (data ?? []).map(toSummary);

  if (courses.length === 0) {
    return (
      <div className="space-y-3 rounded-md border border-dashed border-token p-6 text-center text-sm text-foreground/70">
        <p>{emptyMessage}</p>
        {enableCreateLink ? (
          <Link href="/admin/courses" className="inline-flex items-center justify-center rounded bg-[var(--color-accent)] px-3 py-1.5 text-xs font-medium text-white">
            コースを作成する
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {courses.map((course) => (
        <CourseCard key={course.id} course={course} />
      ))}
    </div>
  );
}
