import { NextResponse } from 'next/server';

/**
 * Next.js 16 proxy boundary.
 * Always emits noindex headers on the admin domain.
 * Server-side Supabase session & role verification are wired in Phase 4.
 */
export function proxy() {
  const response = NextResponse.next();
  response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
