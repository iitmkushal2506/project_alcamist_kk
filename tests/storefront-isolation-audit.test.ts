import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (/\.(ts|tsx|css|mjs)$/.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

describe('Two-app isolation & business compliance audit', () => {
  it('storefront has zero /admin routes, admin URL links, Shiprocket secrets, Telegram, or GST wording', () => {
    const sfSrc = path.resolve(process.cwd(), 'apps/storefront/src');
    expect(existsSync(path.join(sfSrc, 'app/admin'))).toBe(false);
    expect(existsSync(path.join(sfSrc, 'app/api/admin'))).toBe(false);
    expect(existsSync(path.join(sfSrc, 'app/api/webhooks/shiprocket'))).toBe(false);
    expect(existsSync(path.join(sfSrc, 'lib/notifications/telegram.ts'))).toBe(false);

    const files = walkFiles(sfSrc);
    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      const rel = path.relative(process.cwd(), file);
      expect(content, `${rel} must not link to admin.alcamist.in`).not.toContain('admin.alcamist.in');
      expect(content, `${rel} must not reference SHIPROCKET_PASSWORD`).not.toContain('SHIPROCKET_PASSWORD');
      expect(content, `${rel} must not link to /admin route`).not.toMatch(/href=["']\/admin/);
      expect(content, `${rel} must not mention GST on customer storefront`).not.toMatch(/\bGST\b/);
      expect(content, `${rel} must not contain Telegram references`).not.toMatch(/telegram/i);
    }
  });

  it('admin app blocks search indexing and keeps gateway secrets & Telegram out of admin', () => {
    const adminSrc = path.resolve(process.cwd(), 'apps/admin/src');
    expect(existsSync(path.join(adminSrc, 'app/robots.ts'))).toBe(true);
    const robotsText = readFileSync(path.join(adminSrc, 'app/robots.ts'), 'utf8');
    expect(robotsText).toContain("disallow: '/'");

    const files = walkFiles(adminSrc);
    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      const rel = path.relative(process.cwd(), file);
      expect(content, `${rel} must not contain RAZORPAY_KEY_SECRET`).not.toContain('RAZORPAY_KEY_SECRET');
      expect(content, `${rel} must not contain RAZORPAY_WEBHOOK_SECRET`).not.toContain('RAZORPAY_WEBHOOK_SECRET');
      expect(content, `${rel} must not contain CASHFREE_SECRET_KEY`).not.toContain('CASHFREE_SECRET_KEY');
      expect(content, `${rel} must not contain RESEND_API_KEY`).not.toContain('RESEND_API_KEY');
      expect(content, `${rel} must not contain EMAIL_FROM`).not.toContain('EMAIL_FROM');
      expect(content, `${rel} must not contain Telegram references`).not.toMatch(/telegram/i);
    }
  });

  it('public storefront pages contain zero Razorpay, Cashfree, Telegram, or unserved city names', () => {
    const publicFiles = [
      'apps/storefront/src/components/SiteFooter.tsx',
      'apps/storefront/src/components/CartDrawer.tsx',
      'apps/storefront/src/components/HomeSections.tsx',
      'apps/storefront/src/components/ProductDetailClient.tsx',
      'apps/storefront/src/components/TrackOrderClient.tsx',
      'apps/storefront/src/app/about/page.tsx',
      'apps/storefront/src/app/faq/page.tsx',
      'apps/storefront/src/app/policies/privacy/page.tsx',
      'apps/storefront/src/app/policies/terms/page.tsx',
      'apps/storefront/src/app/policies/refunds/page.tsx',
      'apps/storefront/src/app/policies/shipping/page.tsx',
      'apps/storefront/src/lib/store-data.ts',
      'apps/storefront/src/lib/articles-data.ts',
    ];
    for (const rel of publicFiles) {
      const text = readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      expect(text, `${rel} must not mention Razorpay`).not.toMatch(/razorpay/i);
      expect(text, `${rel} must not mention Cashfree`).not.toMatch(/cashfree/i);
      expect(text, `${rel} must not mention Telegram`).not.toMatch(/telegram/i);
      expect(text, `${rel} must not say "ships across India"`).not.toMatch(/ships across india/i);
      expect(text, `${rel} must not name unserved cities`).not.toMatch(
        /\b(Mumbai|Bengaluru|Bangalore|Chennai|Kochi|Kolkata|Hyderabad|Pune)\b/,
      );
    }
  });

  it('no email input exists on customer checkout or order tracking UI', () => {
    const checkout = readFileSync(
      path.resolve(process.cwd(), 'apps/storefront/src/components/CheckoutClient.tsx'),
      'utf8',
    );
    const tracker = readFileSync(
      path.resolve(process.cwd(), 'apps/storefront/src/components/TrackOrderClient.tsx'),
      'utf8',
    );
    expect(checkout).not.toContain('type="email"');
    expect(tracker).not.toContain('type="email"');
  });
});
