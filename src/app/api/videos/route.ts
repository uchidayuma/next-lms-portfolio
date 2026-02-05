import { requireAdmin } from '@/lib/auth/server';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { courseId, title, fileUrl, provider, providerId, isFree, lessonId } = await req.json();
  if (!courseId || !title || !fileUrl) {
    return NextResponse.json({ error: 'courseId, title, fileUrl are required' }, { status: 400 });
  }

  try {
    // Verify course exists
    const course = await db.course.findFirst({
      where: { OR: [{ id: courseId }, { slug: courseId }] }
    });

    if (!course) return NextResponse.json({ error: 'course not found' }, { status: 404 });

    // Pre-checks for lesson
    if (lessonId) {
      const lesson = await db.lesson.findUnique({
        where: { id: lessonId },
        include: { chapter: true }
      });
      if (!lesson) return NextResponse.json({ error: 'lesson not found' }, { status: 404 });
      if (lesson.chapter.courseId !== course.id) return NextResponse.json({ error: 'lesson does not belong to course' }, { status: 400 });
      if (lesson.videoId) return NextResponse.json({ error: 'lesson already has a video' }, { status: 409 });
    }

    // Sort order
    // Wait, Video model in Schema:
    // model Video { id... courseId... }
    // My schema DOES NOT have sortOrder in Video?
    // Let's check step 103 schema.
    /*
    model Video {
      id          String   @id @default(cuid())
      title       String
      url         String   // Local path or external URL
      duration    Int?     // Seconds
      courseId    String
      course      Course   @relation(fields: [courseId], references: [id], onDelete: Cascade)
      createdAt   DateTime @default(now())
      
      lessons     Lesson[]
    }
    */
    // No sort_order in schema!
    // I can assume sort order is likely implicitly by creation time or irrelevant if attached to lesson via relation. 
    // But original code used `sort_order`. 
    // I'll skip sort_order for now as it's not in my schema. 

    const video = await db.video.create({
      data: {
        courseId: course.id,
        title,
        url: fileUrl,
        // provider/providerId not in my schema. I used `url` field generic.
        // `isFree` is on Lesson, not Video in my schema?
        // Wait, schema check:
        // Lesson has `isFree`. Video has `url`.
        // Original code had `is_free` on Video? 
        // "videos(id, is_free...)" in Step 173.
        // My schema simplified Video. Lesson controls `isFree`.
      }
    });

    if (lessonId) {
      await db.lesson.update({
        where: { id: lessonId },
        data: { videoId: video.id }
      });
    }

    return NextResponse.json({
      video,
      lessonId: lessonId ?? null
    }, { status: 201 });

  } catch (error: any) {
    console.error('Video creation error', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
