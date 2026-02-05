import CoursesClient, { AdminCourseSummary } from '@/components/admin/courses-client';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function AdminCoursesPage() {
  const courses = await db.course.findMany({
    include: {
      videos: { select: { id: true } }
    },
    orderBy: { createdAt: 'desc' }
  });

  const summaryCourses: AdminCourseSummary[] = courses.map((course) => ({
    id: course.id,
    slug: course.slug,
    title: course.title,
    description: course.description ?? null,
    createdAt: course.createdAt.toISOString(),
    updatedAt: course.updatedAt.toISOString(),
    videoCount: course.videos.length,
  }));

  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">コース管理</h1>
            <p className="text-sm text-foreground/70">コースの作成と概要管理を行います。</p>
          </div>
        </div>
      </header>

      <CoursesClient initialCourses={summaryCourses} />
    </section>
  );
}
