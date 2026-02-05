'use client';

import { useQuery } from '@tanstack/react-query';
import type { Course, Video } from '@/types/course';
import type { Chapter, Lesson, LearningObjective } from '@/types/learning';

type CourseDetailResponse = {
  course: Course & {
    videos?: Video[];
    chapters?: Array<Chapter & { lessons?: Lesson[] }>;
    objectives?: LearningObjective[];
  };
};

export async function fetchCourseDetail(id: string, signal?: AbortSignal) {
  const res = await fetch(`/api/courses/${encodeURIComponent(id)}`, {
    method: 'GET',
    signal,
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || 'コースの取得に失敗しました。');
  }
  const json = (await res.json()) as CourseDetailResponse;
  const course = json.course;
  const videos = (course.videos ?? []).map((video) => ({
    ...video,
    isFree: video.isFree ?? (video as any).is_free ?? false,
    sortOrder: video.sortOrder ?? (video as any).sort_order ?? undefined,
  }));

  const chapters = (course.chapters ?? []).map((chapter: any) => ({
    id: chapter.id,
    courseId: chapter.courseId ?? chapter.course_id,
    title: chapter.title,
    description: chapter.description ?? null,
    orderIndex: chapter.orderIndex ?? chapter.order_index ?? 0,
    lessons: Array.isArray(chapter.lessons)
      ? chapter.lessons.map((lesson: any) => ({
          id: lesson.id,
          chapterId: lesson.chapterId ?? lesson.chapter_id,
          title: lesson.title,
          description: lesson.description ?? null,
          contentType: lesson.contentType ?? lesson.content_type ?? 'video',
          contentUrl: lesson.contentUrl ?? lesson.content_url ?? null,
          duration: lesson.duration ?? null,
          orderIndex: lesson.orderIndex ?? lesson.order_index ?? 0,
          isFree: lesson.isFree ?? lesson.is_free ?? false,
          videoId: lesson.videoId ?? lesson.video_id ?? null,
          progress: (() => {
            const raw =
              lesson.progress ??
              (Array.isArray(lesson.learning_progress) && lesson.learning_progress.length > 0
                ? lesson.learning_progress[0]
                : undefined);
            if (!raw) return undefined;
            const rawPosition =
              typeof raw.lastPosition === 'number'
                ? raw.lastPosition
                : typeof raw.last_position === 'number'
                  ? raw.last_position
                  : Number(
                      (raw.last_position ?? raw.lastPosition) as number | string | undefined,
                    ) || 0;
            return {
              status: (raw.status as any) ?? 'not_started',
              lastPosition: rawPosition,
              completedAt: (raw.completedAt ?? raw.completed_at ?? null) as string | null,
              updatedAt: (raw.updatedAt ?? raw.updated_at ?? null) as string | null,
            };
          })(),
          objectives: Array.isArray(lesson.objectives ?? lesson.learning_objectives)
            ? (lesson.objectives ?? lesson.learning_objectives).map((objective: any) => ({
                id: objective.id,
                lessonId: objective.lessonId ?? objective.lesson_id,
                title: objective.title,
                description: objective.description ?? undefined,
                orderIndex: objective.orderIndex ?? objective.order_index ?? 0,
                completed: objective.completed ?? false,
              }))
            : [],
        }))
      : [],
  }));

  const allObjectives = chapters.flatMap((chapter) =>
    (chapter.lessons || []).flatMap((lesson: Lesson) => lesson.objectives ?? []),
  );

  const totalObjectives = allObjectives.length;
  const completedObjectives = allObjectives.filter((objective) => objective.completed).length;

  return {
    ...course,
    videos,
    chapters,
    objectiveStats: {
      total: totalObjectives,
      completed: completedObjectives,
    },
  };
}

export function useCourseDetail(id: string) {
  return useQuery({
    queryKey: ['course', id],
    queryFn: ({ signal }) => fetchCourseDetail(id, signal),
    enabled: !!id,
  });
}
