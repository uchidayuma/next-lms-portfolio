'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import CoursePlayer, { type CourseVideo, type CourseChapterNav } from '@/components/video/course-player';

type CatalogCoursePlayerProps = {
  videos: CourseVideo[];
  initialVideoId?: string;
  chapters?: CourseChapterNav[];
};

function createUrl(pathname: string, params: URLSearchParams) {
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function CatalogCoursePlayer({ videos, initialVideoId, chapters }: CatalogCoursePlayerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const searchLessonId = searchParams.get('lesson');

  const firstUnlockedVideo = useMemo(() => videos.find((video) => !video.locked) ?? null, [videos]);

  const activeVideo = useMemo(() => {
    if (videos.length === 0) return undefined;
    if (searchLessonId) {
      const match = videos.find((video) => video.lessonId === searchLessonId);
      if (match) return match;
    }
    if (initialVideoId) {
      const match = videos.find((video) => video.id === initialVideoId);
      if (match) return match;
    }
    const fallback = videos[0];
    if (fallback?.locked && !searchLessonId && firstUnlockedVideo) {
      return firstUnlockedVideo;
    }
    return fallback;
  }, [videos, searchLessonId, initialVideoId, firstUnlockedVideo]);

  useEffect(() => {
    if (!searchLessonId || !activeVideo) return;
    const activeLessonId = activeVideo.lessonId ?? null;
    if (activeLessonId === searchLessonId) return;
    const params = new URLSearchParams(searchParams.toString());
    if (activeLessonId) {
      params.set('lesson', activeLessonId);
    } else {
      params.delete('lesson');
    }
    router.replace(createUrl(pathname, params), { scroll: false });
  }, [searchLessonId, activeVideo, searchParams, router, pathname]);

  const activeVideoId = activeVideo?.id;
  const initialId = activeVideoId ?? initialVideoId ?? firstUnlockedVideo?.id ?? videos[0]?.id;

  const handleVideoChange = useCallback(
    (video: CourseVideo) => {
      const currentLessonParam = searchParams.get('lesson');
      const nextLessonParam = video.lessonId ?? null;
      if (currentLessonParam === nextLessonParam || (!currentLessonParam && !nextLessonParam)) return;
      const params = new URLSearchParams(searchParams.toString());
      if (nextLessonParam) {
        params.set('lesson', nextLessonParam);
      } else {
        params.delete('lesson');
      }
      router.replace(createUrl(pathname, params), { scroll: false });
    },
    [pathname, router, searchParams],
  );

  return (
    <CoursePlayer
      videos={videos}
      initialId={initialId}
      activeVideoId={activeVideoId}
      onVideoChange={handleVideoChange}
      chapters={chapters}
    />
  );
}
