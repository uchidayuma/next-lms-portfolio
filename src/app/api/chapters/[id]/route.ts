import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/server';
import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { withApiErrorHandler } from '@/lib/api/error-handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Update a chapter
export const PATCH = withApiErrorHandler(async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const { title, description, order_index } = await req.json();

  const payload: any = {};
  if (title !== undefined) payload.title = title;
  if (description !== undefined) payload.description = description;
  if (order_index !== undefined) payload.orderIndex = order_index;

  const chapter = await db.chapter.update({
    where: { id },
    data: payload
  });

  const courseId = chapter.courseId;
  revalidatePath(`/dashboard/courses/${courseId}`);
  revalidatePath(`/admin/courses/${courseId}`);

  return NextResponse.json({ chapter: { ...chapter, order_index: chapter.orderIndex } });
});

// Delete a chapter
export const DELETE = withApiErrorHandler(async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;

  // Get info before delete for revalidation
  const chapter = await db.chapter.findUnique({
    where: { id },
    select: { courseId: true }
  });

  if (!chapter) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  await db.chapter.delete({ where: { id } });

  const courseId = chapter.courseId;
  revalidatePath(`/dashboard/courses/${courseId}`);
  revalidatePath(`/admin/courses/${courseId}`);

  return NextResponse.json({ ok: true });
});
