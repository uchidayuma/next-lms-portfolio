import { auth } from '@/auth';
import { db } from '@/lib/db';
import { redirect } from 'next/navigation';
import Link from 'next/link';

export default async function DashboardCoursesPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/api/auth/signin');
  }

  const enrollments = await db.enrollment.findMany({
    where: { userId: session.user.id },
    include: {
      course: {
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  const courses = enrollments.map(e => e.course);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">My Courses</h1>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {courses.length > 0 ? (
          courses.map(course => (
            <div key={course.id} className="border rounded-lg p-4 bg-card">
              <h3 className="font-bold text-lg">{course.title}</h3>
              <p className="text-sm text-foreground/70 mb-4 line-clamp-2">{course.description}</p>
              <Link href={`/catalog/${course.slug || course.id}`} className="text-primary hover:underline text-sm font-medium">
                Continue Learning
              </Link>
            </div>
          ))
        ) : (
          <p className="text-muted-foreground">You are not enrolled in any courses yet.</p>
        )}
      </div>
    </div>
  );
}
