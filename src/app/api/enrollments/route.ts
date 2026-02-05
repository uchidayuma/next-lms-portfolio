import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const adminCheck = await requireAdmin();
  if (!adminCheck.ok) return adminCheck.response;

  const { courseId, userId, userEmail } = await req.json();

  if (!courseId || (!userId && !userEmail)) {
    return NextResponse.json({ error: 'courseId and userId or userEmail required' }, { status: 400 });
  }

  let uid = userId as string | undefined;

  if (!uid && userEmail) {
    const user = await db.user.findUnique({
      where: { email: userEmail },
      select: { id: true }
    });
    if (!user) return NextResponse.json({ error: 'user not found' }, { status: 404 });
    uid = user.id;
  }

  try {
    const enrollment = await db.enrollment.upsert({
      where: {
        userId_courseId: {
          userId: uid!,
          courseId
        }
      },
      create: {
        userId: uid!,
        courseId,
      },
      update: {}
    });

    return NextResponse.json({ enrollment }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed' }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const adminCheck = await requireAdmin();
  if (!adminCheck.ok) return adminCheck.response;

  const url = new URL(req.url);
  const courseId = url.searchParams.get('courseId');

  try {
    const enrollments = await db.enrollment.findMany({
      where: courseId ? { courseId } : {},
      include: {
        user: {
          select: { email: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ enrollments });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
