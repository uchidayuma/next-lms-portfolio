import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { withApiErrorHandler } from '@/lib/api/error-handler';
import { requireAdmin } from '@/lib/auth/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = withApiErrorHandler(async (req: NextRequest) => {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const { lessonId, title, description } = await req.json();

    if (!lessonId || !title) {
        return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Get max order index
    const lastObjective = await db.learningObjective.findFirst({
        where: { lessonId },
        orderBy: { orderIndex: 'desc' },
    });

    const nextOrderIndex = (lastObjective?.orderIndex ?? -1) + 1;

    const objective = await db.learningObjective.create({
        data: {
            lessonId,
            title,
            description: description || null,
            orderIndex: nextOrderIndex,
        }
    });

    return NextResponse.json({ objective });
});
