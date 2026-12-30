import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const mockMaybeSingle = vi.fn();
const mockIn = vi.fn(() => ({
  order: () => ({ maybeSingle: mockMaybeSingle }),
}));
const mockEqChain = {
  eq: vi.fn(),
  in: mockIn,
};
mockEqChain.eq.mockReturnValue(mockEqChain);

vi.mock('@/lib/rate-limit', () => ({
  getClientIp: () => '127.0.0.1',
  enforceRateLimit: vi.fn(async () => ({ allowed: true, remaining: 14 })),
}));

vi.mock('@/lib/supabase/server', () => ({
  hasServiceRoleEnv: () => true,
  createServiceSupabaseClient: () => ({
    from: () => ({
      select: () => mockEqChain,
    }),
  }),
}));

afterEach(() => {
  vi.clearAllMocks();
});

describe('E2E audit regressions', () => {
  it('HomeSections hides Reels & Feedback when empty and keeps Lineup Poster hidden until unhidden', () => {
    const src = readFileSync(
      path.resolve(process.cwd(), 'apps/storefront/src/components/HomeSections.tsx'),
      'utf8',
    );
    expect(src).toContain('SocialVideoReviews');
    expect(src).toContain('WrittenReviewsCarousel');
    expect(src).toContain('{hasRealFeedback && (');
    expect(src).not.toContain('PreviewReelsCarousel');
    expect(src).not.toContain('PreviewWrittenReviewsCarousel');
    expect(src).toContain('const SHOW_LINEUP_POSTER_SECTION = false;');
    expect(src).toContain('{SHOW_LINEUP_POSTER_SECTION && (');
  });

  it('POST /api/orders/track excludes unpaid orders and returns generic 404 with no data leaked', async () => {
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null });

    const { POST } = await import('../apps/storefront/src/app/api/orders/track/route');
    const res = await POST(
      new Request('http://localhost:3000/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber: 'ALC-20261227-271258', phone: '9876543210' }),
      }),
    );

    expect(mockIn).toHaveBeenCalledWith('payment_status', [
      'paid',
      'not_required',
      'needs_review',
      'refund_pending',
      'refunded',
    ]);
    expect(res.status).toBe(404);
    const json = (await res.json()) as { error?: string; order?: unknown };
    expect(json.order).toBeUndefined();
    expect(json.error).toBe('No matching order found. Check your order number and mobile number.');
  });
});
