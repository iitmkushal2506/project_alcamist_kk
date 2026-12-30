import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

function read(rel: string): string {
  return readFileSync(path.resolve(process.cwd(), rel), 'utf8');
}

describe('Responsive & mobile UX invariants across storefront and admin', () => {
  it('enables viewportFit cover for notches & safe areas in both apps', () => {
    expect(read('apps/storefront/src/app/layout.tsx')).toContain("viewportFit: 'cover'");
    expect(read('apps/admin/src/app/layout.tsx')).toContain("viewportFit: 'cover'");
  });

  it('prevents horizontal page scrolling without breaking sticky positioning (overflow-x: clip)', () => {
    expect(read('apps/storefront/src/app/globals.css')).toContain('overflow-x: clip');
    expect(read('apps/admin/src/app/globals.css')).toContain('overflow-x: clip');
  });

  it('keeps cart drawer fitted to mobile dynamic viewport height with safe-area bottom padding', () => {
    const cart = read('apps/storefront/src/components/CartDrawer.tsx');
    expect(cart).toContain('h-[100dvh]');
    expect(cart).toContain('safe-area-inset-bottom');
    expect(cart).toContain('h-11 w-11');
  });

  it('uses >=16px text (text-base) and proper mobile keyboards on checkout, track-order & admin login', () => {
    const checkout = read('apps/storefront/src/components/CheckoutClient.tsx');
    expect(checkout).toContain('inputMode="numeric"');
    expect(checkout).toContain('autoComplete="postal-code"');
    expect(checkout).not.toMatch(/<input[^>]*text-sm/);

    const tracker = read('apps/storefront/src/components/TrackOrderClient.tsx');
    expect(tracker).toContain('inputMode="numeric"');
    expect(tracker).not.toMatch(/<input[^>]*text-sm/);

    const adminLogin = read('apps/admin/src/components/LoginForm.tsx');
    expect(adminLogin).toContain('autoComplete="email"');
    expect(adminLogin).toContain('text-base');
  });

  it('provides a mobile menu with reachable Sign Out button inside apps/admin', () => {
    const adminNav = read('apps/admin/src/components/AdminNav.tsx');
    expect(adminNav).toContain('Open admin navigation');
    expect(adminNav).toContain('Sign Out');
    expect(adminNav).toContain('min-h-[44px]');
  });

  it('handles phone landscape without clipping the hero', () => {
    const css = read('apps/storefront/src/app/globals.css');
    expect(css).toContain('orientation: landscape');
  });

  it('stacks combo and admin order card headers vertically on narrow mobile viewports (no flex-wrap + flex-1 overlap)', () => {
    const offersClient = read('apps/storefront/src/components/FestivalOffersClient.tsx');
    expect(offersClient).toContain('flex flex-col gap-4 border-b border-black/10 p-4 sm:p-6 md:flex-row');

    const adminOrders = read('apps/admin/src/app/orders/page.tsx');
    expect(adminOrders).toContain('flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between');

    const adminHome = read('apps/admin/src/app/page.tsx');
    expect(adminHome).toContain('flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between');

    const adminOffers = read('apps/admin/src/app/offers/page.tsx');
    expect(adminOffers).toContain('flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between');

    const adminProducts = read('apps/admin/src/app/products/page.tsx');
    expect(adminProducts).toContain('flex flex-col gap-4 border-b border-border-warm pb-4 sm:flex-row');
  });
});
