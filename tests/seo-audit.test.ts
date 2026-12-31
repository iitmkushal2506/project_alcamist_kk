import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

import {
  canonicalUrl,
  getCanonicalHost,
  getSiteUrl,
  stripBrandSuffix,
} from '../apps/storefront/src/lib/site-url';
import storefrontRobots from '../apps/storefront/src/app/robots';
import adminRobots from '../apps/admin/src/app/robots';
import { proxy } from '../apps/storefront/src/proxy';

vi.mock('@/lib/catalog', () => ({
  getActiveProducts: vi.fn(async () => [
    { slug: 'crystal-roll-on-stick', updated_at: '2026-12-30T00:00:00.000Z' },
    { slug: 'alum-body-deo-bar', updated_at: '2026-12-30T00:00:00.000Z' },
    { slug: 'alum-spray-deo', updated_at: '2026-12-30T00:00:00.000Z' },
  ]),
  getPublishedArticles: vi.fn(async () => [
    {
      slug: 'getting-started-with-phitkari-care',
      updated_at: '2026-12-30T00:00:00.000Z',
      published_at: '2026-12-23T00:00:00.000Z',
    },
  ]),
  getActiveFestivalOffer: vi.fn(async () => ({
    offer: { is_active: true, updated_at: '2026-12-30T00:00:00.000Z' },
    combos: [],
  })),
}));

const ROOT = process.cwd();
const SF_SRC = path.resolve(ROOT, 'apps/storefront/src');
const SF_APP = path.resolve(SF_SRC, 'app');

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SITE_URL;
});

describe('SEO helpers & canonical origin', () => {
  it('defaults to https://alumist.shop and strips trailing slashes/queries', () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(getSiteUrl()).toBe('https://alumist.shop');
    expect(getCanonicalHost()).toBe('alumist.shop');
    expect(canonicalUrl('/')).toBe('https://alumist.shop/');
    expect(canonicalUrl('/products/crystal-roll-on-stick/?ref=foo#top')).toBe(
      'https://alumist.shop/products/crystal-roll-on-stick',
    );
  });

  it('strips trailing "| Alumist" to prevent double branding', () => {
    expect(stripBrandSuffix('Crystal Roll-On Stick — Potassium Alum Deodorant | Alumist')).toBe(
      'Crystal Roll-On Stick — Potassium Alum Deodorant',
    );
    expect(stripBrandSuffix('Alum Body Deo Bar')).toBe('Alum Body Deo Bar');
  });
});

describe('robots.txt & sitemap.xml rules', () => {
  it('storefront robots allows /, disallows private routes, references sitemap, and does not block assets', () => {
    const res = storefrontRobots();
    const rule = Array.isArray(res.rules) ? res.rules[0] : res.rules;
    expect(rule?.allow).toBe('/');
    expect(rule?.disallow).toEqual(['/api/', '/checkout', '/order-success', '/track-order']);
    expect(rule?.disallow).not.toContain('/_next/');
    expect(res.sitemap).toBe('https://alumist.shop/sitemap.xml');
  });

  it('admin robots disallows everything', () => {
    const res = adminRobots();
    const rule = Array.isArray(res.rules) ? res.rules[0] : res.rules;
    expect(rule?.userAgent).toBe('*');
    expect(rule?.disallow).toBe('/');
  });

  it('storefront sitemap contains only indexable URLs and zero noindex routes', async () => {
    const { default: sitemap } = await import('../apps/storefront/src/app/sitemap');
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls).toContain('https://alumist.shop/');
    expect(urls).toContain('https://alumist.shop/offers');
    expect(urls).toContain('https://alumist.shop/products/crystal-roll-on-stick');
    expect(urls).toContain('https://alumist.shop/guides/getting-started-with-phitkari-care');
    expect(urls).toContain('https://alumist.shop/faq');
    expect(urls).toContain('https://alumist.shop/policies/privacy');

    for (const forbidden of ['/checkout', '/order-success', '/track-order', '/api/']) {
      expect(urls.some((u) => u.includes(forbidden))).toBe(false);
    }

    // No duplicate URLs and every entry includes a valid lastModified date
    expect(new Set(urls).size).toBe(urls.length);
    for (const entry of entries) {
      expect(entry.lastModified).toBeInstanceOf(Date);
    }
  });
});

describe('Canonical host proxy & noindex headers', () => {
  it('redirects www and *.vercel.app hosts to canonical origin with 308', () => {
    const wwwReq = new NextRequest('https://www.alumist.shop/faq?x=1', {
      headers: { host: 'www.alumist.shop', 'x-forwarded-proto': 'https' },
    });
    const wwwRes = proxy(wwwReq);
    expect(wwwRes.status).toBe(308);
    expect(wwwRes.headers.get('location')).toBe('https://alumist.shop/faq?x=1');

    const vercelReq = new NextRequest('https://project-alcamist-kk.vercel.app/guides', {
      headers: { host: 'project-alcamist-kk.vercel.app', 'x-forwarded-proto': 'https' },
    });
    const vercelRes = proxy(vercelReq);
    expect(vercelRes.status).toBe(308);
    expect(vercelRes.headers.get('location')).toBe('https://alumist.shop/guides');
    expect(vercelRes.headers.get('x-robots-tag')).toContain('noindex');
  });

  it('never redirects /api/* requests and adds X-Robots-Tag to private routes', () => {
    const apiReq = new NextRequest('https://project-alcamist-kk.vercel.app/api/webhooks/razorpay', {
      headers: { host: 'project-alcamist-kk.vercel.app', 'x-forwarded-proto': 'https' },
    });
    const apiRes = proxy(apiReq);
    expect(apiRes.status).toBe(200);
    expect(apiRes.headers.get('x-robots-tag')).toContain('noindex');

    const trackReq = new NextRequest('https://alumist.shop/track-order', {
      headers: { host: 'alumist.shop', 'x-forwarded-proto': 'https' },
    });
    const trackRes = proxy(trackReq);
    expect(trackRes.status).toBe(200);
    expect(trackRes.headers.get('x-robots-tag')).toContain('noindex');
  });
});

describe('Storefront & Admin metadata, schema, and assets audit', () => {
  it('public pages declare canonical, openGraph, and unique titles/descriptions', () => {
    const publicFiles = [
      'about/page.tsx',
      'contact/page.tsx',
      'faq/page.tsx',
      'guides/page.tsx',
      'offers/page.tsx',
      'routine/page.tsx',
      'policies/privacy/page.tsx',
      'policies/terms/page.tsx',
      'policies/refunds/page.tsx',
      'policies/shipping/page.tsx',
    ];

    const seenTitles = new Set<string>();
    const seenDescriptions = new Set<string>();

    for (const rel of publicFiles) {
      const src = readFileSync(path.join(SF_APP, rel), 'utf8');
      expect(src, `${rel} canonical`).toContain('canonicalUrl(');
      expect(src, `${rel} openGraph`).toContain('openGraph:');
      expect(src, `${rel} twitter`).toContain('twitter:');

      const titleMatch = src.match(/const\s+[A-Z_]+_TITLE\s*=\s*'([^']+)'/);
      const descMatch = src.match(/const\s+[A-Z_]+_DESC\s*=\s*\r?\n?\s*'([^']+)'/);
      expect(titleMatch, `${rel} title const`).not.toBeNull();
      expect(descMatch, `${rel} desc const`).not.toBeNull();

      const title = titleMatch![1]!;
      const desc = descMatch![1]!;
      expect(seenTitles.has(title), `duplicate title in ${rel}`).toBe(false);
      expect(seenDescriptions.has(desc), `duplicate description in ${rel}`).toBe(false);
      seenTitles.add(title);
      seenDescriptions.add(desc);

      // Keep titles crisp & descriptions in Google's sweet spot (130-165 chars)
      expect(title.length).toBeGreaterThanOrEqual(25);
      expect(title.length).toBeLessThanOrEqual(55);
      expect(desc.length).toBeGreaterThanOrEqual(130);
      expect(desc.length).toBeLessThanOrEqual(165);
    }

    const homeSrc = readFileSync(path.join(SF_APP, 'page.tsx'), 'utf8');
    expect(homeSrc).toContain("canonicalUrl('/')");
    expect(homeSrc).toContain("'@type': 'Organization'");
    expect(homeSrc).toContain("'@type': 'WebSite'");

    const layoutSrc = readFileSync(path.join(SF_APP, 'layout.tsx'), 'utf8');
    expect(layoutSrc).toContain('lang="en-IN"');
    expect(layoutSrc).toContain('getSiteUrl()');
    expect(layoutSrc).toContain("manifest: '/manifest.webmanifest'");
  });

  it('private storefront routes set robots noindex, nofollow', () => {
    for (const rel of ['checkout/page.tsx', 'order-success/page.tsx', 'track-order/page.tsx']) {
      const src = readFileSync(path.join(SF_APP, rel), 'utf8');
      expect(src, rel).toMatch(/robots:\s*\{\s*index:\s*false,\s*follow:\s*false\s*\}/);
    }
  });

  it('admin layout and config prevent indexing and caching', () => {
    const adminLayout = readFileSync(path.resolve(ROOT, 'apps/admin/src/app/layout.tsx'), 'utf8');
    expect(adminLayout).toContain('index: false');
    expect(adminLayout).toContain('follow: false');
    const adminConfig = readFileSync(path.resolve(ROOT, 'apps/admin/next.config.ts'), 'utf8');
    expect(adminConfig).toContain('noindex, nofollow, noarchive');
    expect(adminConfig).toContain('private, no-store');
  });

  it('dynamic product & guide pages emit full schema without inventing reviews', () => {
    const productSrc = readFileSync(path.join(SF_APP, 'products/[slug]/page.tsx'), 'utf8');
    expect(productSrc).toContain('stripBrandSuffix(');
    expect(productSrc).toContain("canonicalUrl(`/products/${product.slug}`)");
    expect(productSrc).toContain('validFrom');
    expect(productSrc).toContain('priceValidUntil');
    expect(productSrc).toContain('hasMerchantReturnPolicy');
    expect(productSrc).toContain('shippingDetails');
    expect(productSrc).toContain('https://schema.org/MerchantReturnNotPermitted');
    expect(productSrc).toContain('https://schema.org/NewCondition');
    expect(productSrc).toContain('if (realReviews.length > 0)');

    const guideSrc = readFileSync(path.join(SF_APP, 'guides/[slug]/page.tsx'), 'utf8');
    expect(guideSrc).toContain('stripBrandSuffix(');
    expect(guideSrc).toContain("canonicalUrl(`/guides/${article.slug}`)");
    expect(guideSrc).toContain("'@type': 'Article'");
    expect(guideSrc).toContain('dateModified');
    expect(guideSrc).toContain('publisher:');

    const faqSrc = readFileSync(path.join(SF_APP, 'faq/page.tsx'), 'utf8');
    expect(faqSrc).toContain("'@type': 'FAQPage'");
  });

  it('removes legacy alcamist.in fallback and stale five-variant wording', () => {
    for (const file of walkFiles(SF_SRC)) {
      if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
      const src = readFileSync(file, 'utf8');
      expect(src, file).not.toContain('alcamist.in');
    }

    const articles = readFileSync(path.join(SF_SRC, 'lib/articles-data.ts'), 'utf8');
    expect(articles).not.toContain('five everyday options');
    const faq = readFileSync(path.join(SF_APP, 'faq/page.tsx'), 'utf8');
    expect(faq).not.toContain('All five Crystal');
  });

  it('ships all required OG images, icons, and logo PNG', () => {
    const assets = [
      'apps/storefront/src/app/favicon.ico',
      'apps/storefront/src/app/icon.png',
      'apps/storefront/src/app/apple-icon.png',
      'apps/admin/src/app/icon.png',
      'apps/storefront/public/icons/icon-192.png',
      'apps/storefront/public/icons/icon-512.png',
      'apps/storefront/public/images/alumist-logo.png',
      'apps/storefront/public/images/alumist-logo-white.png',
      'apps/storefront/public/images/og/og-home.jpg',
      'apps/storefront/public/images/og/og-roll-on.jpg',
      'apps/storefront/public/images/og/og-body-bar.jpg',
      'apps/storefront/public/images/og/og-spray-deo.jpg',
      'apps/storefront/public/images/og/og-guides.jpg',
    ];
    for (const rel of assets) {
      expect(existsSync(path.resolve(ROOT, rel)), rel).toBe(true);
    }
  });
});
