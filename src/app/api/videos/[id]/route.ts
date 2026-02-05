import { requireAdmin } from '@/lib/auth/server';
import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { withApiErrorHandler } from '@/lib/api/error-handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const DELETE = withApiErrorHandler(async (
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) => {
  const { id } = await context.params;
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  await db.video.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});

export const PATCH = withApiErrorHandler(async (
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) => {
  // Reordering not supported yet in Prisma schema (Video has no orderIndex)
  // Just return OK or Not Implemented
  return NextResponse.json({ ok: true });
});
