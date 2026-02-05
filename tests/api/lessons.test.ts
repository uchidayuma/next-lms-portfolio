/**
 * @jest-environment node
 */
import { POST } from '../../src/app/api/lessons/[id]/progress/route';
import { NextRequest } from 'next/server';

jest.mock('../../src/lib/supabase/server', () => {
    const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        upsert: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({
            data: { completed: true },
            error: null
        }),
        single: jest.fn().mockResolvedValue({ data: null, error: null }),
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

describe('Lesson API', () => {
    describe('POST /api/lessons/[id]/progress', () => {
        it('should await createRouteClient', async () => {
            const req = new NextRequest('http://localhost/api/lessons/l1/progress', {
                method: 'POST',
                body: JSON.stringify({ duration: 100, status: 'completed' }),
            });
            const res = await POST(req, { params: Promise.resolve({ id: 'l1' }) });
            expect(res.status).not.toBe(500);
        });
    });
});
