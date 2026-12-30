const DEFAULT_CANONICAL_SITE_URL = 'https://alumist.shop';

/**
 * Single source of truth for the canonical storefront origin.
 * Strips trailing slashes and any accidental query/hash fragments.
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return DEFAULT_CANONICAL_SITE_URL;
  try {
    const parsed = new URL(raw);
    return `${parsed.protocol}//${parsed.host}`.replace(/\/$/, '');
  } catch {
    return DEFAULT_CANONICAL_SITE_URL;
  }
}

export function getCanonicalHost(): string {
  try {
    return new URL(getSiteUrl()).host.toLowerCase();
  } catch {
    return 'alumist.shop';
  }
}

/** Builds a clean absolute canonical URL with no trailing slash (except root `/`). */
export function canonicalUrl(pathname = '/'): string {
  const base = getSiteUrl();
  const cleanPath = pathname.split('?')[0]?.split('#')[0] ?? '/';
  if (!cleanPath || cleanPath === '/') return `${base}/`;
  const normalized = `/${cleanPath.replace(/^\/+/, '').replace(/\/+$/, '')}`;
  return `${base}${normalized}`;
}

/**
 * Removes any trailing `| Alumist` / `— Alumist` suffix so the layout's
 * `%s | Alumist` title template never produces double branding.
 */
export function stripBrandSuffix(rawTitle: string): string {
  return rawTitle
    .replace(/\s*[|\-–—]\s*Alumist\s*$/i, '')
    .trim();
}
