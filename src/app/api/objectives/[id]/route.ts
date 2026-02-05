import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { withApiErrorHandler } from '@/lib/api/error-handler';
import { requireAdmin } from '@/lib/auth/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const DELETE = withApiErrorHandler(async (
    req: NextRequest,
    context: { params: Promise<{ id: string }> },
) => {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const { id } = await context.params;

    await db.learningObjective.delete({
        where: { id }
    });

    return NextResponse.json({ success: true });
});
