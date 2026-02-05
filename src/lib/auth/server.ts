import { NextResponse } from 'next/server';
import { auth } from '@/auth';

export async function requireAdmin() {
  const session = await auth();

  if (!session?.user) {
    return { ok: false as const, response: NextResponse.json({ error: 'unauthorized' }, { status: 401 }) };
  }

  if (session.user.role !== 'admin') {
    return { ok: false as const, response: NextResponse.json({ error: 'forbidden' }, { status: 403 }) };
  }

  return { ok: true as const, session };
}

export async function checkAdmin() {
  const session = await auth();
  return session?.user?.role === 'admin';
}
