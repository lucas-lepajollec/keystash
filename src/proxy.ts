import { NextResponse, type NextRequest } from 'next/server';
import { contentSecurityPolicy, isSameOrigin } from '@/lib/http';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/api/')) {
    if (!SAFE_METHODS.has(request.method) && !isSameOrigin(request.headers)) {
      return NextResponse.json({ error: 'Cross-origin request refused' }, { status: 403 });
    }
    const response = NextResponse.next();
    response.headers.set('Cache-Control', 'no-store');
    return response;
  }

  // Next.js reads the nonce from the request policy and adds it to its scripts.
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const policy = contentSecurityPolicy(nonce, process.env.NODE_ENV === 'development');
  const headers = new Headers(request.headers);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', policy);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', policy);
  return response;
}

export const config = {
  matcher: ['/api/:path*', '/((?!_next/static|.*\\.(?:png|svg|json|ico)$).*)'],
};
