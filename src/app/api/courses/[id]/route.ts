import { requireAdmin } from '@/lib/auth/server';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const course = await db.course.findFirst({
      where: {
        OR: [
          { id },
          { slug: id }
        ]
      },
      include: {
        videos: true,
        chapters: {
          include: {
            lessons: true
          },
          orderBy: { orderIndex: 'asc' }
        }
      }
    });

    if (!course) {
      return NextResponse.json({ error: 'not found' }, { status: 404 });
    }

    return NextResponse.json({ course });
  } catch (error: any) {
    return NextResponse.json({ error: error.message ?? 'failed' }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const adminCheck = await requireAdmin();
  if (!adminCheck.ok) return adminCheck.response;

  const { id } = await context.params;
  const { title, slug, description } = await req.json();

  try {
    const course = await db.course.findFirst({
      where: { OR: [{ id }, { slug: id }] }
    });

    if (!course) {
      return NextResponse.json({ error: 'not found' }, { status: 404 });
    }

    const updated = await db.course.update({
      where: { id: course.id },
      data: {
        title,
        slug,
        description
      }
    });

    return NextResponse.json({ course: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const adminCheck = await requireAdmin();
  if (!adminCheck.ok) return adminCheck.response;

  const { id } = await context.params;

  try {
    const course = await db.course.findFirst({
      where: { OR: [{ id }, { slug: id }] }
    });

    if (course) {
      await db.course.delete({ where: { id: course.id } });
    }

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
