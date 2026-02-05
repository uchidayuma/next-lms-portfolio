import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/server';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function getNextOrderIndex(chapterId: string) {
  const lastLesson = await db.lesson.findFirst({
    where: { chapterId },
    orderBy: { orderIndex: 'desc' }
  });
  return (lastLesson?.orderIndex ?? -1) + 1;
}

export async function POST(req: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const { chapter_id, title, order_index, video_id, is_free } = body;
  const description = body.description ? String(body.description).trim() : null;

  if (!chapter_id || !title) {
    return NextResponse.json({ error: 'chapter_id and title are required' }, { status: 400 });
  }

  let nextOrderIndex: number;
  if (typeof order_index === 'number') {
    nextOrderIndex = order_index;
  } else {
    nextOrderIndex = await getNextOrderIndex(chapter_id);
  }

  try {
    const lesson = await db.lesson.create({
      data: {
        chapterId: chapter_id,
        title,
        description,
        orderIndex: nextOrderIndex,
        videoId: video_id || null,
        isFree: is_free ?? false,
      }
    });

    const chapter = await db.chapter.findUnique({
      where: { id: chapter_id },
      select: { courseId: true }
    });

    if (chapter?.courseId) {
      revalidatePath(`/dashboard/courses/${chapter.courseId}`);
      revalidatePath(`/admin/courses/${chapter.courseId}`);
    }

    return NextResponse.json({ lesson });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
