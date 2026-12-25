import { describe, expect, it, vi, afterEach } from 'vitest';
import { hmacSha256Base64, hmacSha256Hex } from '@alcamist/shared/server';
import { CashfreeGateway } from '../apps/storefront/src/lib/payments/cashfree';
import { RazorpayGateway } from '../apps/storefront/src/lib/payments/razorpay';
import { TelegramNotificationProvider } from '../apps/storefront/src/lib/notifications/telegram';
import { POST as cashfreeWebhookPost } from '../apps/storefront/src/app/api/webhooks/cashfree/route';
import { POST as courierWebhookPost } from '../apps/storefront/src/app/api/webhooks/courier/route';
import { POST as razorpayWebhookPost } from '../apps/storefront/src/app/api/webhooks/razorpay/route';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('CashfreeGateway official API & HMAC-SHA256 Base64 verification', () => {
  const appId = 'TEST_CF_APP_123456';
  const secretKey = 'cfsk_ma_test_secret_key_abcdef123456';
  const gateway = new CashfreeGateway(appId, secretKey, 'sandbox', '2025-01-01');

  it('verifies Base64 HMAC-SHA256 over (timestamp + rawBody) and rejects forged/tampered bodies', () => {
    const timestamp = '1735171200000';
    const rawBody =
      '{"type":"PAYMENT_SUCCESS_WEBHOOK","data":{"order":{"order_id":"ALC-20261225-TEST01","order_amount":549.00,"order_currency":"INR"},"payment":{"cf_payment_id":"987654321","payment_status":"SUCCESS","payment_amount":549.00,"payment_currency":"INR"}}}';
    const validSig = hmacSha256Base64(`${timestamp}${rawBody}`, secretKey);

    expect(gateway.verifyWebhookSignature(rawBody, validSig, timestamp)).toBe(true);
    expect(gateway.verifyWebhookSignature(rawBody, 'forged_sig==', timestamp)).toBe(false);
    // Missing timestamp must fail
    expect(gateway.verifyWebhookSignature(rawBody, validSig, '')).toBe(false);
    // Any whitespace or decimal formatting change alters rawBody and MUST fail
    expect(gateway.verifyWebhookSignature(rawBody + ' ', validSig, timestamp)).toBe(false);
    expect(
      gateway.verifyWebhookSignature(rawBody.replace('549.00', '549'), validSig, timestamp),
    ).toBe(false);
  });

  it('creates Cashfree order via official sandbox POST /pg/orders payload and headers', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          cf_order_id: '2149460581',
          order_id: 'ALC-20261225-TEST01',
          order_amount: 549.0,
          order_currency: 'INR',
          payment_session_id: 'session_sandbox_abc123',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const result = await gateway.createOrder({
      orderNumber: 'ALC-20261225-TEST01',
      amountPaise: 54900,
      currency: 'INR',
      customerName: 'Aarav Sharma',
      customerPhone: '9876543210',
      returnUrl: 'https://project-alcamist-store-kk.vercel.app/order-success?order={order_id}',
      notifyUrl: 'https://project-alcamist-store-kk.vercel.app/api/webhooks/cashfree',
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe('https://sandbox.cashfree.com/pg/orders');
    expect(init?.method).toBe('POST');
    const headers = init?.headers as Record<string, string>;
    expect(headers['x-client-id']).toBe(appId);
    expect(headers['x-client-secret']).toBe(secretKey);
    expect(headers['x-api-version']).toBe('2025-01-01');
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({
      order_id: 'ALC-20261225-TEST01',
      order_amount: 549,
      order_currency: 'INR',
      customer_details: {
        customer_phone: '9876543210',
        customer_name: 'Aarav Sharma',
      },
    });
    expect(body.customer_details.customer_email).toBeUndefined();
    expect(result).toMatchObject({
      gateway: 'cashfree',
      gatewayOrderId: 'ALC-20261225-TEST01',
      amountPaise: 54900,
      currency: 'INR',
      paymentSessionId: 'session_sandbox_abc123',
      checkoutMode: 'sandbox',
      providerReferenceId: '2149460581',
    });
  });

  it('fetches and normalizes payment attempts via GET /pg/orders/{order_id}/payments', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          {
            cf_payment_id: 111222333,
            order_id: 'ALC-20261225-TEST01',
            payment_status: 'PENDING',
            payment_amount: 549.0,
            payment_currency: 'INR',
            payment_message: 'Waiting for bank confirmation',
          },
          {
            cf_payment_id: 444555666,
            order_id: 'ALC-20261225-TEST01',
            payment_status: 'SUCCESS',
            payment_amount: 549.0,
            payment_currency: 'INR',
            payment_message: 'Transaction successful',
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const attempts = await gateway.fetchOrderPayments('ALC-20261225-TEST01');
    expect(fetchSpy.mock.calls[0]![0]).toBe(
      'https://sandbox.cashfree.com/pg/orders/ALC-20261225-TEST01/payments',
    );
    expect(attempts).toHaveLength(2);
    expect(attempts[0]).toMatchObject({ status: 'PENDING', gatewayPaymentId: '111222333', amountPaise: 54900 });
    expect(attempts[1]).toMatchObject({ status: 'SUCCESS', gatewayPaymentId: '444555666', amountPaise: 54900 });
  });
});

describe('Dormant RazorpayGateway HMAC verification', () => {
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
