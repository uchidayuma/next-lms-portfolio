/**
 * @jest-environment node
 */
import { POST as createTopic } from '../../src/app/api/community/topics/route';
import { POST as createPost } from '../../src/app/api/community/topics/[topicId]/posts/route';
import { DELETE as deletePost, PATCH as updatePost } from '../../src/app/api/community/posts/[postId]/route';
import { NextRequest } from 'next/server';

jest.mock('../../src/lib/supabase/server', () => {
    const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: { role: 'user', id: 'test-user-id' }, error: null }),
        maybeSingle: jest.fn().mockResolvedValue({ data: { role: 'user', id: 'test-user-id' }, error: null }),
        insert: jest.fn().mockReturnThis(),
        delete: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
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

describe('Community API', () => {
    describe('POST /api/community/topics', () => {
        it('should await createRouteClient', async () => {
            const req = new NextRequest('http://localhost/api/community/topics', {
                method: 'POST',
                body: JSON.stringify({ title: 'Test Topic' }),
            });
            const res = await createTopic(req);
            expect(res.status).not.toBe(500);
        });
    });

    describe('POST /api/community/topics/[topicId]/posts', () => {
        it('should await createRouteClient', async () => {
            const req = new NextRequest('http://localhost/api/community/topics/t1/posts', {
                method: 'POST',
                body: JSON.stringify({ content: 'Test Post', topicId: 't1' }),
            });
            const res = await createPost(req, { params: Promise.resolve({ topicId: 't1' }) });
            expect(res.status).not.toBe(500);
        });
    });

    describe('DELETE /api/community/posts/[postId]', () => {
        it('should await createRouteClient', async () => {
            const req = new NextRequest('http://localhost/api/community/posts/p1', {
                method: 'DELETE',
            });
            const res = await deletePost(req, { params: Promise.resolve({ postId: 'p1' }) });
            expect(res.status).not.toBe(500);
        });
    });

    describe('PATCH /api/community/posts/[postId]', () => {
        it('should await createRouteClient', async () => {
            const req = new NextRequest('http://localhost/api/community/posts/p1', {
                method: 'PATCH',
                body: JSON.stringify({ content: 'Updated Content' }),
            });
            const res = await updatePost(req, { params: Promise.resolve({ postId: 'p1' }) });
            expect(res.status).not.toBe(500);
        });
    });
});
