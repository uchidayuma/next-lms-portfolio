import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/server';
import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { withApiErrorHandler } from '@/lib/api/error-handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Update a lesson
export const PATCH = withApiErrorHandler(async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const { title, description, order_index, video_id, is_free } = await req.json();

  const payload: any = {};
  if (title !== undefined) payload.title = title;
  if (description !== undefined) payload.description = description;
  if (order_index !== undefined) payload.orderIndex = order_index;
  if (video_id !== undefined) payload.videoId = video_id;
  if (is_free !== undefined) payload.isFree = !!is_free;

  const lesson = await db.lesson.update({
    where: { id },
    data: payload
  });

  return NextResponse.json({ lesson: { ...lesson, order_index: lesson.orderIndex, video_id: lesson.videoId, is_free: lesson.isFree } });
});

// Delete a lesson
export const DELETE = withApiErrorHandler(async (_req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await params;

  // First, get the course_id from the lesson to be deleted
  const lesson = await db.lesson.findUnique({
    where: { id },
    include: { chapter: true }
  });

  if (!lesson) {
    return NextResponse.json({ error: 'Lesson not found' }, { status: 404 });
  }

  const courseId = lesson.chapter?.courseId;

  await db.lesson.delete({ where: { id } });

  if (courseId) {
    // Revalidate the course detail page
    revalidatePath(`/dashboard/courses/${courseId}`);
    // Also revalidate the admin course edit page
    revalidatePath(`/admin/courses/${courseId}`);
  }

  return NextResponse.json({ ok: true });
});
