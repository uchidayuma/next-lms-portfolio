import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { auth } from '@/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const courses = await db.course.findMany({
      where: { isPublished: true },
      include: {
        videos: true,
        chapters: {
          include: {
            lessons: true
          },
          orderBy: { orderIndex: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ courses });
  } catch (error) {
    console.error('[COURSES_GET]', error);
    return NextResponse.json({ error: 'Internal Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== 'admin') {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { title, description, slug } = await req.json();

    if (!title || !slug) {
      return NextResponse.json({ error: 'title and slug are required' }, { status: 400 });
    }

    const existingCourse = await db.course.findUnique({
      where: { slug }
    });

    if (existingCourse) {
      return NextResponse.json({ error: 'slug already exists' }, { status: 400 });
    }

    const course = await db.course.create({
      data: {
        title,
        description,
        slug,
        isPublished: false,
      }
    });

    return NextResponse.json({ course }, { status: 201 });
  } catch (error) {
    console.error('[COURSES_POST]', error);
    return NextResponse.json({ error: 'Internal Error' }, { status: 500 });
  }
}

