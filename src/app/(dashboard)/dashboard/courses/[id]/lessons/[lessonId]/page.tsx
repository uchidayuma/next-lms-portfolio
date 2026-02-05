import { HydrationBoundary, QueryClient, dehydrate } from '@tanstack/react-query';
import { fetchCourseDetail } from '@/hooks/useCourseDetail';
import { LessonDetail } from './lesson-detail';

export const dynamic = 'force-dynamic';

interface LessonPageProps {
  params: Promise<{ id: string; lessonId: string }>;
}

export default async function LessonDetailPage({ params }: LessonPageProps) {
  const { id, lessonId } = await params;
  const queryClient = new QueryClient();

  try {
    await queryClient.prefetchQuery({
      queryKey: ['course', id],
      queryFn: ({ signal }) => fetchCourseDetail(id, signal),
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('Failed to prefetch course detail for lesson page', err);
    }
  }

  const dehydratedState = dehydrate(queryClient);

  return (
    <HydrationBoundary state={dehydratedState}>
      <LessonDetail courseId={id} lessonId={lessonId} />
    </HydrationBoundary>
  );
}
