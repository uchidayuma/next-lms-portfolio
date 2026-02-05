import { NextResponse } from 'next/server';

type RouteHandler = (req: any, context?: any) => Promise<Response> | Response;

const INTERNAL_ERROR_RESPONSE = NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });

function isPromiseLike(value: unknown): value is Promise<any> {
  return !!value && typeof value === 'object' && typeof (value as any).then === 'function';
}

async function resolveParams(context: any) {
  if (!context || typeof context !== 'object') return undefined;
  const params = (context as any).params;
  if (!params) return undefined;
  if (isPromiseLike(params)) {
    try {
      return await params;
    } catch (err) {
      console.error('Failed to resolve route params promise', err);
      return undefined;
    }
  }
  if (typeof params === 'object') return params;
  return undefined;
}

export function withApiErrorHandler<T extends RouteHandler>(handler: T): T {
  return (async (req: Parameters<T>[0], context?: Parameters<T>[1]) => {
    try {
      return await handler(req, context);
    } catch (error) {
      const request = req as Request;
      const method = request.method;
      let path = 'unknown';
      let search = '';
      try {
        const url = new URL(request.url);
        path = url.pathname;
        search = url.search;
      } catch {
        // ignore malformed URL parsing issues
      }

      console.error('--- API ROUTE ERROR ---');
      console.error(`Method: ${method}`);
      console.error(`Path: ${path}`);
      if (search) console.error(`Query: ${search}`);
      const params = await resolveParams(context);
      if (params) console.error('Route params:', params);
      if (error instanceof Error) {
        console.error(error);
      } else {
        console.error('Non-error thrown value:', error);
      }
      console.error('--- END API ROUTE ERROR ---');

      if (error instanceof Response) {
        return error;
      }

      return INTERNAL_ERROR_RESPONSE.clone();
    }
  }) as T;
}
