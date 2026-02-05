import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { withApiErrorHandler } from '@/lib/api/error-handler';
import { auth } from '@/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = withApiErrorHandler(async (
  req: NextRequest,
  context: { params: Promise<{ courseId: string; userId: string }> }
) => {
  const { courseId, userId } = await context.params;
  const session = await auth();

  // Only allow checking own enrollment or if admin
  if (session?.user?.id !== userId && session?.user?.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const enrollment = await db.enrollment.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId,
      }
    }
  });

  return NextResponse.json({ isEnrolled: !!enrollment });
});
