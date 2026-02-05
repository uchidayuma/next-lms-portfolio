import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { auth } from '@/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: objectiveId } = await context.params;
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }

    const { completed } = await req.json().catch(() => ({ completed: false })) as { completed?: boolean };
    const isCompleted = !!completed;
    const userId = session.user.id;

    // We skip gamification logic for now as simplified schema doesn't support XP.

    // Upsert objective progress
    // Note: My schema `ObjectiveProgress` doesn't have `completed` boolean, it implies existence = completed.
    // Wait, let's check schema.
    // model ObjectiveProgress { ... user, objective ... } 
    // It's a join table. If record exists, it's completed? 
    // Or I should have added `completed` boolean. 
    // Checking step 103 schema artifact... 
    // `model ObjectiveProgress { ... }` 
    // It doesn't have extra fields! Just relations and ID/Timestamps.
    // So existence means completed.

    if (isCompleted) {
      await db.objectiveProgress.create({
        data: {
          userId,
          objectiveId
        }
      }).catch(() => { }); // Ignore unique constraint if already exists
    } else {
      // If not completed, delete the record
      await db.objectiveProgress.deleteMany({
        where: {
          userId,
          objectiveId
        }
      });
    }

    return NextResponse.json({
      progress: { objective_id: objectiveId, completed: isCompleted },
      gamification: null
    });
  } catch (error) {
    console.error('[OBJECTIVE_COMPLETE]', error);
    return NextResponse.json({ error: 'Internal Error' }, { status: 500 });
  }
}
