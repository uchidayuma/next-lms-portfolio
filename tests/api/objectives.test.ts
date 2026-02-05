/**
 * @jest-environment node
 */
import { POST } from '../../src/app/api/objectives/route';
import { DELETE } from '../../src/app/api/objectives/[id]/route';
import { POST as completeObjective } from '../../src/app/api/objectives/[id]/complete/route';
import { NextRequest, NextResponse } from 'next/server';

// IMPORTANT: We mock createRouteClient to return a PROMISE.
// This ensures that if the API route code forgets 'await', it will try to access .auth on the Promise, which will fail.
jest.mock('../../src/lib/supabase/server', () => {
    const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: { role: 'admin' }, error: null }),
        maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
        insert: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        upsert: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
    };

    const mockSupabase = {
        auth: {
            getSession: jest.fn().mockResolvedValue({
                data: { session: { user: { id: 'test-user-id' } } },
            }),
        },
        from: jest.fn().mockReturnValue(mockQueryBuilder),
    };

    return {
        createRouteClient: jest.fn().mockResolvedValue(mockSupabase),
    };
});

describe('POST /api/objectives', () => {
    it('should await createRouteClient', async () => {
        const req = new NextRequest('http://localhost/api/objectives', {
            method: 'POST',
            body: JSON.stringify({ lessonId: 'lesson-1', title: 'New Obj', description: 'Desc' }),
        });
        const res = await POST(req);
        expect(res.status).not.toBe(500);
    });
});

describe('DELETE /api/objectives/[id]', () => {
    it('should await createRouteClient', async () => {
        const req = new NextRequest('http://localhost/api/objectives/o1', { method: 'DELETE' });
        const res = await DELETE(req, { params: Promise.resolve({ id: 'o1' }) });
        expect(res.status).not.toBe(500);
    });
});

describe('POST /api/objectives/[id]/complete', () => {
    it('should await createRouteClient', async () => {
        const req = new NextRequest('http://localhost/api/objectives/o1/complete', {
            method: 'POST',
            body: JSON.stringify({ completed: true }),
        });
        const res = await completeObjective(req, { params: Promise.resolve({ id: 'o1' }) });
        expect(res.status).not.toBe(500);
    });
});

describe('API Route: /api/objectives', () => {
    it('should successfully await createRouteClient and check session', async () => {
        // Create a mock request
        const req = new NextRequest('http://localhost/api/objectives', {
            method: 'POST',
            body: JSON.stringify({ lessonId: 'lesson-1', title: 'New Obj', description: 'Desc' }),
        });

        // Call the handler
        const response = await POST(req);

        // Assertions
        expect(response).toBeDefined();
        // If auth succeeds, it should try to insert (or whatever the logic is).
        // Even if it fails later validation, reaching this point means it successfully awaited the client.

        // We expect getting 400 or 200, not 500 (TypeError)
        expect(response.status).not.toBe(500);
    });
});
