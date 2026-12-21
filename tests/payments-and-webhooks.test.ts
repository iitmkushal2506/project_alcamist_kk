import { describe, expect, it, vi, afterEach } from 'vitest';
import { hmacSha256Hex } from '@alcamist/shared/server';
import { RazorpayGateway } from '../apps/storefront/src/lib/payments/razorpay';
import { TelegramNotificationProvider } from '../apps/storefront/src/lib/notifications/telegram';
import { POST as courierWebhookPost } from '../apps/storefront/src/app/api/webhooks/courier/route';
import { POST as razorpayWebhookPost } from '../apps/storefront/src/app/api/webhooks/razorpay/route';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('RazorpayGateway HMAC verification', () => {
  const keyId = 'rzp_test_1234567890';
  const keySecret = 'test_key_secret_abcdefgh';
  const webhookSecret = 'test_webhook_secret_xyz123';
  const gateway = new RazorpayGateway(keyId, keySecret, webhookSecret);

  it('verifies valid webhook HMAC against exact raw body and rejects forged/tampered bodies', () => {
    const rawBody = '{"event":"payment.captured","payload":{"payment":{"entity":{"id":"pay_1","order_id":"order_1","amount":54900,"currency":"INR"}}}}';
    const validSig = hmacSha256Hex(rawBody, webhookSecret);

    expect(gateway.verifyWebhookSignature(rawBody, validSig)).toBe(true);
    expect(gateway.verifyWebhookSignature(rawBody, 'forged_signature')).toBe(false);
    // Changing whitespace alters the raw body hash and MUST fail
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

  it('creates Razorpay order via official POST /v1/orders payload', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({ id: 'order_mocked_001', amount: 69900, currency: 'INR' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const result = await gateway.createOrder({
      orderNumber: 'ALC-20261221-TEST01',
      amountPaise: 69900,
      currency: 'INR',
      notes: { order_number: 'ALC-20261221-TEST01' },
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe('https://api.razorpay.com/v1/orders');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toMatchObject({
      amount: 69900,
      currency: 'INR',
      receipt: 'ALC-20261221-TEST01',
    });
    expect(result.gatewayOrderId).toBe('order_mocked_001');
  });
});

describe('TelegramNotificationProvider graceful degradation', () => {
  it('silently skips when Telegram env vars are omitted', async () => {
    const provider = new TelegramNotificationProvider(undefined, undefined);
    const res = await provider.sendOrderPaidAlert({
      orderNumber: 'ALC-20261221-TEST01',
      customerName: 'Test User',
      customerPhone: '9876543210',
      totalPaise: 69900,
      itemCount: 2,
      city: 'Mumbai',
      state: 'Maharashtra',
      trackingUrl: 'https://alcamist.in/track-order?order=ALC-20261221-TEST01',
    });

    expect(res.sent).toBe(false);
    expect(res.skippedReason).toBe('telegram_not_configured');
  });

  it('never throws when Telegram API returns HTTP 500', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('internal error', { status: 500 }),
    );
    const provider = new TelegramNotificationProvider('123456:fake_token', '999999');
    const res = await provider.sendMerchantAlert({
      title: 'Test alert',
      message: 'Should not throw',
    });

    expect(res.sent).toBe(false);
    expect(res.error).toBe('telegram_http_500');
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
