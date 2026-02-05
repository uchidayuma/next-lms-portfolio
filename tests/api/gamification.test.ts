/**
 * @jest-environment node
 */
import { GET } from '../../src/app/api/gamification/route';

jest.mock('../../src/lib/supabase/server', () => {
    const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
            data: { xp: 100, level: 2 },
            error: null
        }),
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

describe('Gamification API', () => {
    describe('GET /api/gamification', () => {
        it('should await createRouteClient', async () => {
            const res = await GET();
            expect(res.status).not.toBe(500);
        });
    });
});
