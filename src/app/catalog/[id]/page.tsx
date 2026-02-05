import type { Metadata } from 'next';
import { headers } from 'next/headers';
import type { CourseVideo, CourseChapterNav } from '@/components/video/course-player';
import { CatalogCoursePlayer } from './course-player-client';
import { auth } from '@/auth';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

type CourseApiResponse = {
  id: string;
  slug: string;
  title: string;
  description?: string;
  chapters?: Array<{
    id: string;
    title: string;
    description?: string | null;
    lessons?: Array<{
      id: string;
      title: string;
      videoId?: string | null;
      video_id?: string | null;
      isFree?: boolean;
      is_free?: boolean;
      attachments?: {
        id: string;
        fileName: string;
        url: string;
      }[];
    }>;
  }>;
  videos: Array<{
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
  }>;
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    const res = await fetch(`${baseUrl}/api/courses/${id}`, { cache: 'no-store' });
    if (!res.ok) {
      return { title: 'コース', description: 'コースの読み込みに失敗しました。' };
    }
    const data = await res.json();
    const course = data.course as CourseApiResponse;
    return { title: course.title, description: course.description };
  } catch (error) {
    console.error('Error in generateMetadata:', error);
    return { title: 'コース', description: undefined };
  }
}

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const rawLessonParam = query.lesson;
  const initialLessonId = Array.isArray(rawLessonParam) ? rawLessonParam[0] : rawLessonParam;

  const host = (await headers()).get('host');
  const protocol = host?.startsWith('localhost') ? 'http' : 'https';
  const baseUrl = `${protocol}://${host}`;
  const res = await fetch(`${baseUrl}/api/courses/${id}`, { cache: 'no-store' });

  if (!res.ok) {
    return <div>コースの読み込みに失敗しました。</div>;
  }
  const data = await res.json();
  const course = data.course as CourseApiResponse;

  let viewerHasAccess = false;
  try {
    const session = await auth();
    if (session?.user?.id) {
      const enrollment = await db.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: session.user.id,
            courseId: course.id
          }
        }
      });
      viewerHasAccess = !!enrollment;
    }
  } catch (err) {
    console.warn('Failed to determine course access on catalog page', err);
    viewerHasAccess = false;
  }

  const videos: CourseVideo[] = course.videos.map((video) => {
    // Logic: Free videos are always viewable.
    // If user is enrolled, they can view "locked" videos too? 
    // Actually the logic below says: locked if NOT viewerAccess AND NOT isFree.
    const locked = !viewerHasAccess && !video.isFree;
    return {
      id: video.id,
      title: video.title,
      fileUrl: locked ? '' : video.fileUrl,
      provider: video.provider,
      providerId: locked ? null : video.providerId,
      lessonId: video.lessonId ?? null,
      lessonDescription: video.lessonDescription ?? null,
      isFree: video.isFree,
      objectivesTotal: video.objectivesTotal,
      objectivesCompleted: video.objectivesCompleted,
      locked,
    };
  });

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const chaptersForPlayer: CourseChapterNav[] = Array.isArray((course as any).chapters)
    ? (course as any).chapters.map((chapter: any) => ({
      id: chapter.id,
      title: chapter.title,
      description: chapter.description ?? null,
      lessons: Array.isArray(chapter.lessons)
        ? chapter.lessons.map((lesson: any) => ({
          id: lesson.id,
          title: lesson.title,
          videoId: lesson.videoId ?? lesson.video_id ?? null,
          isFree: lesson.isFree ?? lesson.is_free ?? false,
          attachments: lesson.attachments ?? [],
        }))
        : [],
    }))
    : [];
  const initialVideoId = initialLessonId ? videos.find((video) => video.lessonId === initialLessonId)?.id : undefined;
  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">{course.title}</h1>
        {course.description && (
          <p className="text-foreground/80 max-w-prose whitespace-pre-line">{course.description}</p>
        )}
      </header>
      <CatalogCoursePlayer videos={videos} initialVideoId={initialVideoId} chapters={chaptersForPlayer} />
    </section>
  );
}
