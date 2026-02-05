import Link from 'next/link';
import { cn } from '@/lib/utils';

export type CourseSummary = {
  id: string;
  slug: string;
  title: string;
  description?: string;
  videosCount?: number;
  freeVideosCount?: number;
  href?: string;
};

interface CourseCardProps {
  course: CourseSummary;
  className?: string;
}

export function CourseCard({ course, className }: CourseCardProps) {
  const content = (
    <article
      className={cn(
        'h-full rounded border border-token bg-[var(--color-surface)] p-4 transition hover:bg-white/5',
        className,
      )}
    >
      <div className="flex h-full flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold leading-tight line-clamp-2">{course.title}</h2>
          {course.description ? (
            <p className="mt-2 text-sm text-foreground/70 line-clamp-3">{course.description}</p>
          ) : null}
        </div>
        <div className="mt-auto text-xs text-foreground/60">
          <span>{course.videosCount ?? 0}本の動画</span>
          {course.freeVideosCount ? (
            <span className="ml-2 rounded bg-black/10 px-1.5 py-0.5 text-[11px] dark:bg-white/10">
              無料プレビュー {course.freeVideosCount}本
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );

  if (course.href) {
    return (
      <Link href={course.href} className="block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]">
        {content}
      </Link>
    );
  }

  return content;
}
