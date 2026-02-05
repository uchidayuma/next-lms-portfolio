/**
 * @jest-environment node
 */
import { GET } from '../../src/app/api/stream/[guid]/route';
import { NextRequest } from 'next/server';

jest.mock('../../src/lib/supabase/server', () => {
    const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({
            data: { course_id: 'c1', is_free: true },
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

// Mock environment variables
const originalEnv = process.env;

describe('Stream API', () => {
    beforeEach(() => {
        process.env = { ...originalEnv, BUNNY_CDN_URL: 'https://bunny', BUNNY_SECURITY_KEY: 'secret' };
    });

    afterEach(() => {
        process.env = originalEnv;
    });

    describe('GET /api/stream/[guid]', () => {
        it('should await createRouteClient', async () => {
            const req = new NextRequest('http://localhost/api/stream/video-123');
            const res = await GET(req, { params: Promise.resolve({ guid: 'video-123' }) });
            // Should properly connect and return URL (or error if logic fails, but not 500 from TypeError)
            expect(res.status).not.toBe(500);
        });
    });
});
