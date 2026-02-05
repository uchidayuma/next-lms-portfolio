import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { auth } from '@/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
    const { id } = await context.params;
    const session = await auth();
    const userId = session?.user?.id;

    try {
        const objectives = await db.learningObjective.findMany({
            where: { lessonId: id },
            orderBy: { orderIndex: 'asc' }
        });

        let completedIds: Set<string> = new Set();
        /* eslint-disable @typescript-eslint/no-explicit-any */
        if (userId) {
            // ObjectiveProgress existence implies completion
            const progress = await db.objectiveProgress.findMany({
                where: {
                    userId,
                    objectiveId: { in: objectives.map((o: any) => o.id) },
                },
                select: { objectiveId: true }
            });
            progress.forEach((p: any) => completedIds.add(p.objectiveId));
        }

        const payload = objectives.map((obj: any) => ({
            id: obj.id,
            title: obj.title,
            description: obj.description,
            orderIndex: obj.orderIndex,
            completed: completedIds.has(obj.id)
        }));

        return NextResponse.json({ objectives: payload });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
