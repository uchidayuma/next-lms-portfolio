'use client';

import { useQuery } from '@tanstack/react-query';
import type { Course } from '@/types/course';

type CoursesResponse = {
  courses: Array<
    Course & {
      freeVideosCount?: number;
      videosCount?: number;
    }
  >;
};

async function fetchCourses(signal?: AbortSignal) {
  const res = await fetch('/api/courses', {
    method: 'GET',
    signal,
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || 'コースの取得に失敗しました。');
  }
  const json = (await res.json()) as CoursesResponse;
  return json.courses.map((course) => ({
    ...course,
    videos: (course.videos ?? []).map((video: any) => ({
      id: String(video.id),
      title: video.title ?? '',
      fileUrl: video.fileUrl ?? video.file_url ?? '',
      provider: video.provider ?? undefined,
      providerId: video.providerId ?? video.provider_id ?? null,
      sortOrder: video.sortOrder ?? video.sort_order ?? undefined,
      isFree: video.isFree ?? video.is_free ?? false,
      createdAt: video.createdAt ?? video.created_at ?? '',
    })),
  }));
}

export function useCourses() {
  return useQuery({
    queryKey: ['courses'],
    queryFn: ({ signal }) => fetchCourses(signal),
  });
}
