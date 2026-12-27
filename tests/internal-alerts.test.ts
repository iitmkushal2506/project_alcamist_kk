import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { safeEqualString } from '@alcamist/shared/server';

const VALID_SECRET = 'a'.repeat(64);

const mockEnforceRateLimit = vi.fn(async () => ({ allowed: true, remaining: 9 }));
const mockEmailSend = vi.fn();

const notificationLogs = new Map<
  string,
  {
    id: string;
    order_id: string | null;
    order_number: string | null;
    alert_type: string;
    status: string;
    error_message: string | null;
    provider_message_id: string | null;
  }
>();

let fakeOrder: {
  id: string;
  order_number: string;
  payment_status: string;
  needs_review_reason: string | null;
  customer_name: string;
  customer_phone: string;
  total_paise: number;
  order_items: Array<{
    product_name_snapshot: string;
    variant_title_snapshot: string;
    quantity: number;
    line_total_paise: number;
  }>;
} | null = null;

vi.mock('@/lib/rate-limit', () => ({
  getClientIp: () => '127.0.0.1',
  enforceRateLimit: (...args: unknown[]) => mockEnforceRateLimit(...(args as [])),
}));

vi.mock('@/lib/notifications/email', () => ({
  createEmailProvider: () => ({
    providerName: 'resend',
    send: (...args: unknown[]) => mockEmailSend(...args),
  }),
}));

vi.mock('@/lib/supabase/server', () => ({
  hasServiceRoleEnv: () => true,
  createServiceSupabaseClient: () => ({
    from: (table: string) => {
      if (table === 'notification_logs') {
        return {
          select: () => ({
            eq: (_col: string, val: string) => ({
              maybeSingle: async () => ({ data: notificationLogs.get(val) ?? null }),
            }),
          }),
          insert: (row: {
            order_id: string | null;
            order_number: string | null;
            alert_type: string;
            idempotency_key: string;
            status: string;
          }) => ({
            select: () => ({
              single: async () => {
                if (notificationLogs.has(row.idempotency_key)) {
                  return { data: null, error: { message: 'duplicate' } };
                }
                const saved = {
                  id: `log-${notificationLogs.size + 1}`,
                  order_id: row.order_id,
                  order_number: row.order_number,
                  alert_type: row.alert_type,
                  status: row.status,
                  error_message: null,
                  provider_message_id: null,
                };
                notificationLogs.set(row.idempotency_key, saved);
                return { data: saved, error: null };
              },
            }),
          }),
          update: (patch: {
            status: string;
            error_message?: string | null;
            provider_message_id?: string | null;
          }) => ({
            eq: (_col: string, id: string) => {
              for (const entry of notificationLogs.values()) {
                if (entry.id === id) {
                  entry.status = patch.status;
                  entry.error_message = patch.error_message ?? null;
                  if ('provider_message_id' in patch) {
                    entry.provider_message_id = patch.provider_message_id ?? null;
                  }
                }
              }
              return Promise.resolve({ error: null });
            },
          }),
        };
      }
      if (table === 'orders') {
        return {
          select: () => ({
            eq: (_col: string, id: string) => ({
              maybeSingle: async () => ({
                data: fakeOrder && fakeOrder.id === id ? fakeOrder : null,
                error: null,
              }),
            }),
          }),
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    },
  }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  notificationLogs.clear();
  fakeOrder = null;
});

describe('Internal alert route (/api/internal/alerts) & admin isolation', () => {
  it('safeEqualString performs exact match and rejects length/content mismatches', () => {
    expect(safeEqualString(VALID_SECRET, VALID_SECRET)).toBe(true);
    expect(safeEqualString(VALID_SECRET, 'b'.repeat(64))).toBe(false);
    expect(safeEqualString(VALID_SECRET, 'short')).toBe(false);
  });

  it('returns 503 when INTERNAL_ALERT_SECRET is missing or shorter than 32 chars', async () => {
    vi.stubEnv('INTERNAL_ALERT_SECRET', 'too-short');
    const { POST } = await import('../apps/storefront/src/app/api/internal/alerts/route');
    const res = await POST(
      new Request('http://localhost:3000/api/internal/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-alert-secret': 'too-short' },
        body: JSON.stringify({ kind: 'test', requestId: 'req-12345678' }),
      }),
    );
    expect(res.status).toBe(503);
  });

  it('returns 401 when shared secret header is missing or invalid', async () => {
    vi.stubEnv('INTERNAL_ALERT_SECRET', VALID_SECRET);
    const { POST } = await import('../apps/storefront/src/app/api/internal/alerts/route');

    const missing = await POST(
      new Request('http://localhost:3000/api/internal/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'test', requestId: 'req-12345678' }),
      }),
    );
    expect(missing.status).toBe(401);

    const wrong = await POST(
      new Request('http://localhost:3000/api/internal/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-alert-secret': 'b'.repeat(64) },
        body: JSON.stringify({ kind: 'test', requestId: 'req-12345678' }),
      }),
    );
    expect(wrong.status).toBe(401);
  });

  it('returns 429 when rate limited', async () => {
    vi.stubEnv('INTERNAL_ALERT_SECRET', VALID_SECRET);
    mockEnforceRateLimit.mockResolvedValueOnce({ allowed: false, remaining: 0 });
    const { POST } = await import('../apps/storefront/src/app/api/internal/alerts/route');
    const res = await POST(
      new Request('http://localhost:3000/api/internal/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-alert-secret': VALID_SECRET },
        body: JSON.stringify({ kind: 'test', requestId: 'req-12345678' }),
      }),
    );
    expect(res.status).toBe(429);
  });

  it('sends test alert once per requestId, logs to notification_logs, and returns outcome', async () => {
    vi.stubEnv('INTERNAL_ALERT_SECRET', VALID_SECRET);
    vi.stubEnv('EMAIL_FROM', 'Alumist Orders <onboarding@resend.dev>');
    vi.stubEnv('MERCHANT_ALERT_EMAIL', 'contactalumist@gmail.com');
    mockEmailSend.mockResolvedValueOnce({
      sent: true,
      provider: 'resend',
      messageId: 'email_test_001',
    });

    const { POST } = await import('../apps/storefront/src/app/api/internal/alerts/route');
    const first = await POST(
      new Request('http://localhost:3000/api/internal/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-alert-secret': VALID_SECRET },
        body: JSON.stringify({
          kind: 'test',
          requestId: 'req-test-0001',
          requestedBy: 'admin@example.com',
        }),
      }),
    );
    expect(first.status).toBe(200);
    const firstJson = (await first.json()) as Record<string, unknown>;
    expect(firstJson).toMatchObject({
      ok: true,
      status: 'sent',
      alertType: 'test_alert',
      provider: 'resend',
      messageId: 'email_test_001',
    });
    expect(notificationLogs.get('test_alert:req-test-0001')?.status).toBe('sent');
    expect(mockEmailSend).toHaveBeenCalledTimes(1);

    // Duplicate retry with same requestId MUST NOT send again
    const dup = await POST(
      new Request('http://localhost:3000/api/internal/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-alert-secret': VALID_SECRET },
        body: JSON.stringify({
          kind: 'test',
          requestId: 'req-test-0001',
          requestedBy: 'admin@example.com',
        }),
      }),
    );
    expect(dup.status).toBe(200);
    expect(await dup.json()).toMatchObject({
      ok: false,
      status: 'skipped',
      skippedReason: 'already_sent',
    });
    expect(mockEmailSend).toHaveBeenCalledTimes(1);
  });

  it('resends paid order alert once per requestId, logs failures, and rejects unpaid orders', async () => {
    vi.stubEnv('INTERNAL_ALERT_SECRET', VALID_SECRET);
    vi.stubEnv('EMAIL_FROM', 'Alumist Orders <onboarding@resend.dev>');
    vi.stubEnv('MERCHANT_ALERT_EMAIL', 'contactalumist@gmail.com');

    const { POST } = await import('../apps/storefront/src/app/api/internal/alerts/route');

    // Unpaid order rejected
    fakeOrder = {
      id: '90000000-0000-4000-8000-000000000099',
      order_number: 'ALC-20261227-UNPAID',
      payment_status: 'pending',
      needs_review_reason: null,
      customer_name: 'Buyer',
      customer_phone: '9876543210',
      total_paise: 30900,
      order_items: [],
    };
    const unpaid = await POST(
      new Request('http://localhost:3000/api/internal/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-alert-secret': VALID_SECRET },
        body: JSON.stringify({
          kind: 'resend_order',
          orderId: fakeOrder.id,
          requestId: 'req-resend-unpaid',
        }),
      }),
    );
    expect(unpaid.status).toBe(400);

    // Paid order resend sends once & logs sent
    fakeOrder.payment_status = 'paid';
    fakeOrder.order_number = 'ALC-20261227-PAID01';
    fakeOrder.order_items = [
      {
        product_name_snapshot: 'Crystal Roll-On Stick',
        variant_title_snapshot: 'Crystal',
        quantity: 1,
        line_total_paise: 24900,
      },
    ];
    mockEmailSend.mockResolvedValueOnce({
      sent: false,
      provider: 'resend',
      error: 'resend_http_500',
    });

    const failedResend = await POST(
      new Request('http://localhost:3000/api/internal/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-alert-secret': VALID_SECRET },
        body: JSON.stringify({
          kind: 'resend_order',
          orderId: fakeOrder.id,
          requestId: 'req-resend-0001',
        }),
      }),
    );
    expect(failedResend.status).toBe(200);
    expect(await failedResend.json()).toMatchObject({
      ok: false,
      status: 'failed',
      alertType: 'order_paid',
      orderNumber: 'ALC-20261227-PAID01',
      error: 'resend_http_500',
    });
    expect(
      notificationLogs.get(`order_paid:${fakeOrder.id}:resend:req-resend-0001`)?.status,
    ).toBe('failed');

    // Separate requestId succeeds without colliding with previous attempt or webhook alerts
    mockEmailSend.mockResolvedValueOnce({
      sent: true,
      provider: 'resend',
      messageId: 'email_resend_002',
    });
    const okResend = await POST(
      new Request('http://localhost:3000/api/internal/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-alert-secret': VALID_SECRET },
        body: JSON.stringify({
          kind: 'resend_order',
          orderId: fakeOrder.id,
          requestId: 'req-resend-0002',
        }),
      }),
    );
    expect(okResend.status).toBe(200);
    expect(await okResend.json()).toMatchObject({
      ok: true,
      status: 'sent',
      messageId: 'email_resend_002',
    });
  });

  it('admin alert actions verify admin session via requireAdminOrThrow before calling storefront', () => {
    const src = readFileSync(
      path.resolve(process.cwd(), 'apps/admin/src/app/actions.ts'),
      'utf8',
    );
    const sendTestBlock = src.slice(src.indexOf('export async function sendTestAlertAction'));
    const resendBlock = src.slice(src.indexOf('export async function resendOrderAlertAction'));
    expect(sendTestBlock.indexOf('await requireAdminOrThrow()')).toBeGreaterThan(-1);
    expect(sendTestBlock.indexOf('await requireAdminOrThrow()')).toBeLessThan(
      sendTestBlock.indexOf('callStorefrontAlertEndpoint'),
    );
    expect(resendBlock.indexOf('await requireAdminOrThrow()')).toBeGreaterThan(-1);
    expect(resendBlock.indexOf('await requireAdminOrThrow()')).toBeLessThan(
      resendBlock.indexOf('callStorefrontAlertEndpoint'),
    );
  });
});
