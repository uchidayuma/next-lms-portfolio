import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/server';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function getNextOrderIndex(courseId: string) {
  const lastChapter = await db.chapter.findFirst({
    where: { courseId },
    orderBy: { orderIndex: 'desc' }
  });
  return (lastChapter?.orderIndex ?? -1) + 1;
}

export async function POST(req: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { course_id, title, description } = await req.json();

  if (!course_id || !title) {
    return NextResponse.json({ error: 'course_id and title are required' }, { status: 400 });
  }

  try {
    const nextOrderIndex = await getNextOrderIndex(course_id);

    const chapter = await db.chapter.create({
      data: {
        courseId: course_id,
        title,
        description,
        orderIndex: nextOrderIndex,
      }
    });

    revalidatePath(`/dashboard/courses/${course_id}`);
    revalidatePath(`/admin/courses/${course_id}`);

    return NextResponse.json({ chapter });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
