import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/server';
import { db } from '@/lib/db';
import { withApiErrorHandler } from '@/lib/api/error-handler';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = withApiErrorHandler(async (
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) => {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id: lessonId } = await context.params;
  const formData = await req.formData();
  const file = formData.get('file') as File;

  if (!file) {
    return NextResponse.json({ error: 'File is required' }, { status: 400 });
  }

  // Local file storage logic
  const buffer = Buffer.from(await file.arrayBuffer());
  const filename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
  // Use a subdirectory for organization: public/uploads/attachments/
  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'attachments');

  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), buffer);

  const publicUrl = `/uploads/attachments/${filename}`;

  // Save to DB
  // explicit cast to any due to Prisma generation/TS sync issue in build environment
  const attachment = await (db as any).lessonAttachment.create({
    data: {
      lessonId,
      name: file.name,
      url: publicUrl,
    }
  });

  return NextResponse.json({
    message: 'File uploaded successfully',
    attachment: {
      id: attachment.id,
      lessonId: attachment.lessonId,
      fileName: attachment.name,
      url: attachment.url,
      createdAt: attachment.createdAt
    }
  });
});
