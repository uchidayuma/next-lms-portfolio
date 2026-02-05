import type { Metadata } from 'next';
import { HydrationBoundary, QueryClient, dehydrate } from '@tanstack/react-query';
import { fetchCourseDetail } from '@/hooks/useCourseDetail';
import { CourseDetail } from './course-detail';

export const dynamic = 'force-dynamic';

async function getCourseMetadata(id: string) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL || ''}/api/courses/${id}`, {
      cache: 'no-store',
    });
    if (!res.ok) throw new Error('not found');
    const data = await res.json();
    return data.course as { title: string; description?: string };
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const course = await getCourseMetadata(id);
  if (!course) return { title: '学習', description: undefined };
  return { title: `${course.title} | 学習`, description: course.description };
}

export default async function DashboardCoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const queryClient = new QueryClient();
  try {
    await queryClient.prefetchQuery({
      queryKey: ['course', id],
      queryFn: ({ signal }) => fetchCourseDetail(id, signal),
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('Failed to prefetch course detail', err);
    }
  }

  const dehydratedState = dehydrate(queryClient);

  return (
    <HydrationBoundary state={dehydratedState}>
      <CourseDetail courseId={id} />
    </HydrationBoundary>
  );
}
