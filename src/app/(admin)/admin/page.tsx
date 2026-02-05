import { db } from "@/lib/db";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const session = await auth();
  if (session?.user?.role !== 'admin') {
    redirect('/');
  }

  const [courseCount, userCount, enrollmentCount] = await Promise.all([
    db.course.count(),
    db.user.count(),
    db.enrollment.count()
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border bg-card text-card-foreground shadow">
          <div className="flex flex-row items-center justify-between space-y-0 p-6 pb-2">
            <h3 className="tracking-tight text-sm font-medium">Total Courses</h3>
          </div>
          <div className="p-6 pt-0">
            <div className="text-2xl font-bold">{courseCount}</div>
          </div>
        </div>
        <div className="rounded-xl border bg-card text-card-foreground shadow">
          <div className="flex flex-row items-center justify-between space-y-0 p-6 pb-2">
            <h3 className="tracking-tight text-sm font-medium">Total Users</h3>
          </div>
          <div className="p-6 pt-0">
            <div className="text-2xl font-bold">{userCount}</div>
          </div>
        </div>
        <div className="rounded-xl border bg-card text-card-foreground shadow">
          <div className="flex flex-row items-center justify-between space-y-0 p-6 pb-2">
            <h3 className="tracking-tight text-sm font-medium">Total Enrollments</h3>
          </div>
          <div className="p-6 pt-0">
            <div className="text-2xl font-bold">{enrollmentCount}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
