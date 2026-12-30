import { NextResponse, type NextRequest } from 'next/server';
import { getCanonicalHost, getSiteUrl } from '@/lib/site-url';

const NOINDEX_PREFIXES = ['/checkout', '/order-success', '/track-order', '/api/'];

/**
 * Enforces:
 * 1) Single canonical host & HTTPS in production (redirects `www.` and `*.vercel.app`
 *    to `NEXT_PUBLIC_SITE_URL` with 308 Permanent Redirect so previews/duplicates never compete).
 * 2) `X-Robots-Tag: noindex, nofollow, noarchive` on private storefront routes.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hostHeader = (request.headers.get('host') ?? '').toLowerCase();
  const forwardedProto = (request.headers.get('x-forwarded-proto') ?? '').toLowerCase();
  const canonicalHost = getCanonicalHost();
  const canonicalOrigin = getSiteUrl();

  const isLocal =
    hostHeader.startsWith('localhost') ||
    hostHeader.startsWith('127.0.0.1') ||
    hostHeader.startsWith('192.168.');
  const isApi = pathname.startsWith('/api/');

  // Redirect alternate production hosts (`www.` or `*.vercel.app`) & plain HTTP to canonical origin
  if (!isLocal && !isApi && canonicalHost) {
    const isVercelAlias = hostHeader.endsWith('.vercel.app') && hostHeader !== canonicalHost;
    const isWwwVariant = hostHeader === `www.${canonicalHost}`;
    const isHttp = forwardedProto === 'http';

    if (isVercelAlias || isWwwVariant || isHttp) {
      const target = new URL(`${pathname}${search}`, canonicalOrigin);
      const res = NextResponse.redirect(target, 308);
      res.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return res;
    }
  }

  const response = NextResponse.next();

  // Never index private routes or any non-canonical preview host
  const isPrivatePath = NOINDEX_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix),
  );
  if (isPrivatePath || (!isLocal && hostHeader.endsWith('.vercel.app'))) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icons/|images/|ingredients/).*)'],
};
