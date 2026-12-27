import { describe, expect, it, vi, afterEach } from 'vitest';
import { hmacSha256Base64, hmacSha256Hex } from '@alcamist/shared/server';
import { CashfreeGateway } from '../apps/storefront/src/lib/payments/cashfree';
import { RazorpayGateway } from '../apps/storefront/src/lib/payments/razorpay';
import { ResendEmailProvider } from '../apps/storefront/src/lib/notifications/email/resend';
import {
  buildMerchantAlertEmailContent,
  sendMerchantOrderAlertOnce,
} from '../apps/storefront/src/lib/notifications/merchant-alerts';
import { getActivePaymentGatewayName } from '../apps/storefront/src/lib/payments';
import { POST as cashfreeWebhookPost } from '../apps/storefront/src/app/api/webhooks/cashfree/route';
import { POST as courierWebhookPost } from '../apps/storefront/src/app/api/webhooks/courier/route';
import { POST as razorpayWebhookPost } from '../apps/storefront/src/app/api/webhooks/razorpay/route';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('Active payment gateway selection', () => {
  it('defaults to razorpay and switches cleanly to cashfree via PAYMENT_GATEWAY', () => {
    vi.stubEnv('PAYMENT_GATEWAY', '');
    expect(getActivePaymentGatewayName()).toBe('razorpay');

    vi.stubEnv('PAYMENT_GATEWAY', 'razorpay');
    expect(getActivePaymentGatewayName()).toBe('razorpay');

    vi.stubEnv('PAYMENT_GATEWAY', 'cashfree');
    expect(getActivePaymentGatewayName()).toBe('cashfree');
  });
});

describe('RazorpayGateway official API & HMAC verification', () => {
  const keyId = 'rzp_test_1234567890';
  const keySecret = 'test_key_secret_abcdefgh';
  const webhookSecret = 'test_webhook_secret_xyz123';
  const gateway = new RazorpayGateway(keyId, keySecret, webhookSecret);

  it('verifies valid webhook HMAC against exact raw body and rejects forged/tampered bodies', () => {
    const rawBody =
      '{"event":"payment.captured","payload":{"payment":{"entity":{"id":"pay_1","order_id":"order_1","amount":54900,"currency":"INR"}}}}';
    const validSig = hmacSha256Hex(rawBody, webhookSecret);

    expect(gateway.verifyWebhookSignature(rawBody, validSig)).toBe(true);
    expect(gateway.verifyWebhookSignature(rawBody, 'forged_signature')).toBe(false);
    expect(gateway.verifyWebhookSignature(rawBody + ' ', validSig)).toBe(false);
  });

  it('verifies checkout signature (order_id|payment_id) and rejects tampering', () => {
    const validSig = hmacSha256Hex('order_abc|pay_xyz', keySecret);
    expect(
      gateway.verifyCheckoutSignature({
        gatewayOrderId: 'order_abc',
        gatewayPaymentId: 'pay_xyz',
        signature: validSig,
      }),
    ).toBe(true);
    expect(
      gateway.verifyCheckoutSignature({
        gatewayOrderId: 'order_abc',
        gatewayPaymentId: 'pay_tampered',
        signature: validSig,
      }),
    ).toBe(false);
  });

  it('fetches and normalizes payment attempts via GET /v1/orders/{order_id}/payments', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          items: [
            {
              id: 'pay_failed_1',
              order_id: 'order_test_1',
              status: 'failed',
              amount: 44900,
              currency: 'INR',
              error_description: 'Card declined',
            },
            {
              id: 'pay_ok_1',
              order_id: 'order_test_1',
              status: 'captured',
              amount: 44900,
              currency: 'INR',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const attempts = await gateway.fetchOrderPayments('order_test_1');
    expect(fetchSpy.mock.calls[0]![0]).toBe(
      'https://api.razorpay.com/v1/orders/order_test_1/payments',
    );
    expect(attempts).toHaveLength(2);
    expect(attempts[0]).toMatchObject({ status: 'FAILED', gatewayPaymentId: 'pay_failed_1' });
    expect(attempts[1]).toMatchObject({ status: 'SUCCESS', gatewayPaymentId: 'pay_ok_1', amountPaise: 44900 });
  });
});

describe('Dormant CashfreeGateway official API & HMAC-SHA256 Base64 verification', () => {
  const appId = 'TEST_CF_APP_123456';
  const secretKey = 'cfsk_ma_test_secret_key_abcdef123456';
  const gateway = new CashfreeGateway(appId, secretKey, 'sandbox', '2025-01-01');

  it('verifies Base64 HMAC-SHA256 over (timestamp + rawBody) and rejects forged/tampered bodies', () => {
    const timestamp = '1735171200000';
    const rawBody =
      '{"type":"PAYMENT_SUCCESS_WEBHOOK","data":{"order":{"order_id":"ALC-20261225-TEST01","order_amount":549.00,"order_currency":"INR"}}}';
    const validSig = hmacSha256Base64(`${timestamp}${rawBody}`, secretKey);

    expect(gateway.verifyWebhookSignature(rawBody, validSig, timestamp)).toBe(true);
    expect(gateway.verifyWebhookSignature(rawBody, 'forged_sig==', timestamp)).toBe(false);
    expect(gateway.verifyWebhookSignature(rawBody, validSig, '')).toBe(false);
    expect(gateway.verifyWebhookSignature(rawBody + ' ', validSig, timestamp)).toBe(false);
  });
});

describe('ResendEmailProvider & merchant email alerts', () => {
  it('skips silently when RESEND_API_KEY is omitted and omits full address from alert body', async () => {
    const provider = new ResendEmailProvider(undefined);
    const res = await provider.send({
      from: 'Alumist Orders <onboarding@resend.dev>',
      to: ['contactalumist@gmail.com'],
      subject: 'Test',
      html: '<p>Test</p>',
      text: 'Test',
    });
    expect(res.sent).toBe(false);
    expect(res.skippedReason).toBe('resend_api_key_not_configured');

    const content = buildMerchantAlertEmailContent({
      alertType: 'order_paid',
      orderId: 'ord-1',
      orderNumber: 'ALC-20261227-AA11BB',
      customerName: 'Customer One',
      customerPhone: '9876543210',
      totalPaise: 54900,
      items: [{ name: 'Crystal Roll-On Stick', variant: 'Rose', quantity: 1, lineTotalPaise: 44900 }],
      adminOrderUrl: 'https://admin.example.com/orders?order=ALC-20261227-AA11BB',
      idempotencyKey: 'order_paid:ord-1',
    });

    expect(content.text).toContain('ALC-20261227-AA11BB');
    expect(content.text).toContain('Customer One');
    expect(content.text).toContain('9876543210');
    expect(content.text).toContain('https://admin.example.com/orders?order=ALC-20261227-AA11BB');
    expect(content.text).not.toContain('Flat');
  });

  it('calls official Resend POST /emails with Bearer, User-Agent, and Idempotency-Key', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ id: 'email_123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const provider = new ResendEmailProvider('re_test_123456');
    const res = await provider.send({
      from: 'Alumist Orders <onboarding@resend.dev>',
      to: ['contactalumist@gmail.com'],
      subject: 'Paid order',
      html: '<p>Paid</p>',
      text: 'Paid',
      idempotencyKey: 'order_paid:ord-1',
    });

    expect(res).toMatchObject({ sent: true, provider: 'resend', messageId: 'email_123' });
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe('https://api.resend.com/emails');
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer re_test_123456');
    expect(headers['User-Agent']).toBe('alumist-storefront/1.0');
    expect(headers['Idempotency-Key']).toBe('order_paid:ord-1');
  });

  it('enforces send-once alerts and never throws when email sending fails', async () => {
    vi.stubEnv('EMAIL_FROM', 'Alumist Orders <onboarding@resend.dev>');
    vi.stubEnv('MERCHANT_ALERT_EMAIL', 'contactalumist@gmail.com');

    const logs = new Map<string, { id: string; status: string; error_message: string | null }>();
    const fakeSupabase = {
      from: (table: string) => {
        if (table === 'notification_logs') {
          return {
            select: () => ({
              eq: (_col: string, val: string) => ({
                maybeSingle: async () => ({ data: logs.get(val) ?? null }),
              }),
            }),
            insert: (row: { idempotency_key: string; status: string }) => ({
              select: () => ({
                single: async () => {
                  if (logs.has(row.idempotency_key)) {
                    return { data: null, error: { message: 'duplicate' } };
                  }
                  const saved = { id: `log-${logs.size + 1}`, status: row.status, error_message: null };
                  logs.set(row.idempotency_key, saved);
                  return { data: saved, error: null };
                },
              }),
            }),
            update: (patch: { status: string; error_message?: string | null }) => ({
              eq: (_col: string, id: string) => {
                for (const entry of logs.values()) {
                  if (entry.id === id) {
                    entry.status = patch.status;
                    entry.error_message = patch.error_message ?? null;
                  }
                }
                return Promise.resolve({ error: null });
              },
            }),
          };
        }
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  customer_name: 'Buyer',
                  customer_phone: '9876543210',
                  total_paise: 44900,
                  needs_review_reason: null,
                  order_items: [
                    {
                      product_name_snapshot: 'Crystal Roll-On Stick',
                      variant_title_snapshot: 'Rose',
                      quantity: 1,
                      line_total_paise: 44900,
                    },
                  ],
                },
              }),
            }),
          }),
        };
      },
    } as unknown as Parameters<typeof sendMerchantOrderAlertOnce>[0];

    const sendSpy = vi.fn().mockResolvedValueOnce({
      sent: true,
      provider: 'resend',
      messageId: 'msg_1',
    });

    const first = await sendMerchantOrderAlertOnce(
      fakeSupabase,
      { orderId: 'ord-1', orderNumber: 'ALC-20261227-AA11BB', alertType: 'order_paid' },
      { providerName: 'resend', send: sendSpy },
    );
    expect(first.sent).toBe(true);
    expect(sendSpy).toHaveBeenCalledTimes(1);

    // Second call with the same order MUST skip (send-once)
    const second = await sendMerchantOrderAlertOnce(
      fakeSupabase,
      { orderId: 'ord-1', orderNumber: 'ALC-20261227-AA11BB', alertType: 'order_paid' },
      { providerName: 'resend', send: sendSpy },
    );
    expect(second.sent).toBe(false);
    expect(second.skippedReason).toBe('already_sent');
    expect(sendSpy).toHaveBeenCalledTimes(1);

    // Failed email MUST NOT throw and MUST log failure status
    const failProvider = {
      providerName: 'resend',
      send: vi.fn().mockResolvedValueOnce({
        sent: false,
        provider: 'resend',
        error: 'resend_http_500',
      }),
    };
    const failed = await sendMerchantOrderAlertOnce(
      fakeSupabase,
      { orderId: 'ord-2', orderNumber: 'ALC-20261227-CC22DD', alertType: 'order_paid' },
      failProvider,
    );
    expect(failed.sent).toBe(false);
    expect(failed.error).toBe('resend_http_500');
    expect(logs.get('order_paid:ord-2')?.status).toBe('failed');
  });
});

describe('Webhook route authentication guards', () => {
  it('rejects forged Razorpay webhook signature with 400', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service_role_key_placeholder_1234567890');
    vi.stubEnv('RAZORPAY_KEY_ID', 'rzp_test_1234567890');
    vi.stubEnv('RAZORPAY_KEY_SECRET', 'test_secret_1234567890');
    vi.stubEnv('RAZORPAY_WEBHOOK_SECRET', 'webhook_secret_1234567890');

    const req = new Request('http://localhost:3000/api/webhooks/razorpay', {
      method: 'POST',
      headers: { 'x-razorpay-signature': 'deadbeef_forged' },
      body: JSON.stringify({ event: 'payment.captured' }),
    });

    const res = await razorpayWebhookPost(req);
    expect(res.status).toBe(400);
  });

  it('rejects forged Cashfree webhook signature with 400', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service_role_key_placeholder_1234567890');
    vi.stubEnv('CASHFREE_APP_ID', 'TEST_CF_APP_12345');
    vi.stubEnv('CASHFREE_SECRET_KEY', 'cfsk_ma_test_secret_1234567890');

    const req = new Request('http://localhost:3000/api/webhooks/cashfree', {
      method: 'POST',
      headers: {
        'x-webhook-signature': 'forged_base64_sig==',
        'x-webhook-timestamp': '1735171200000',
      },
      body: JSON.stringify({ type: 'PAYMENT_SUCCESS_WEBHOOK' }),
    });

    const res = await cashfreeWebhookPost(req);
    expect(res.status).toBe(400);
  });

  it('rejects unauthorized courier webhook token with 401', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service_role_key_placeholder_1234567890');
    vi.stubEnv('COURIER_WEBHOOK_TOKEN', 'super_secret_courier_token_12345');

    const req = new Request('http://localhost:3000/api/webhooks/courier', {
      method: 'POST',
      headers: { 'x-api-key': 'wrong_token' },
      body: JSON.stringify({ awb: 'AWB123', current_status: 'IN TRANSIT' }),
    });

    const res = await courierWebhookPost(req);
    expect(res.status).toBe(401);
  });
});
