import type {
  CreateGatewayOrderInput,
  GatewayOrderResult,
  GatewayPaymentAttempt,
  PaymentGateway,
  VerifyPaymentSignatureInput,
} from '@alcamist/shared';
import { hmacSha256Hex, safeEqualString } from '@alcamist/shared/server';

export function hasRazorpayEnv(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

/**
 * Razorpay implementation of PaymentGateway (official REST API v1).
 * - Create Order: POST https://api.razorpay.com/v1/orders (Basic Auth)
 * - Fetch Order Payments: GET https://api.razorpay.com/v1/orders/{order_id}/payments
 * - Checkout Signature: HMAC-SHA256(order_id + "|" + payment_id, RAZORPAY_KEY_SECRET)
 * - Webhook Signature: HMAC-SHA256(rawBody, RAZORPAY_WEBHOOK_SECRET) via X-Razorpay-Signature
 */
export class RazorpayGateway implements PaymentGateway {
  readonly name = 'razorpay' as const;

  constructor(
    private readonly keyId: string,
    private readonly keySecret: string,
    private readonly webhookSecret?: string,
  ) {}

  private authHeader(): string {
    return `Basic ${Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64')}`;
  }

  async createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrderResult> {
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: this.authHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: input.amountPaise,
        currency: input.currency,
        receipt: input.orderNumber,
        notes: input.notes ?? {},
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'unknown_error');
      throw new Error(`Razorpay order creation failed (${response.status}): ${errorText}`);
    }

    const data = (await response.json()) as {
      id: string;
      amount: number;
      currency: string;
    };

    return {
      gateway: 'razorpay',
      gatewayOrderId: data.id,
      amountPaise: data.amount,
      currency: 'INR',
      publicCheckoutKey: this.keyId,
    };
  }

  async fetchOrderPayments(gatewayOrderId: string): Promise<GatewayPaymentAttempt[]> {
    const response = await fetch(
      `https://api.razorpay.com/v1/orders/${encodeURIComponent(gatewayOrderId)}/payments`,
      {
        method: 'GET',
        headers: {
          Authorization: this.authHeader(),
        },
        cache: 'no-store',
      },
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'unknown_error');
      throw new Error(`Razorpay payments fetch failed (${response.status}): ${errorText}`);
    }

    const data = (await response.json()) as {
      items?: Array<{
        id?: string;
        order_id?: string;
        status?: string;
        amount?: number;
        currency?: string;
        error_description?: string;
      }>;
    };

    return (data.items ?? []).map((item) => {
      const rawStatus = (item.status ?? '').toLowerCase();
      let status: GatewayPaymentAttempt['status'] = 'UNKNOWN';
      if (rawStatus === 'captured') status = 'SUCCESS';
      else if (rawStatus === 'authorized' || rawStatus === 'created') status = 'PENDING';
      else if (rawStatus === 'failed') status = 'FAILED';

      return {
        gatewayOrderId: item.order_id ?? gatewayOrderId,
        gatewayPaymentId: item.id ?? '',
        status,
        amountPaise: typeof item.amount === 'number' ? item.amount : -1,
        currency: (item.currency ?? 'INR').toUpperCase(),
        message: item.error_description,
      };
    });
  }

  verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean {
    if (!this.webhookSecret || !signatureHeader) return false;
    const expected = hmacSha256Hex(rawBody, this.webhookSecret);
    return safeEqualString(expected, signatureHeader.trim());
  }

  verifyCheckoutSignature(input: VerifyPaymentSignatureInput): boolean {
    if (!input.gatewayOrderId || !input.gatewayPaymentId || !input.signature) return false;
    const payload = `${input.gatewayOrderId}|${input.gatewayPaymentId}`;
    const expected = hmacSha256Hex(payload, this.keySecret);
    return safeEqualString(expected, input.signature.trim());
  }
}

export function createRazorpayGateway(): RazorpayGateway {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!keyId || !keySecret) {
    throw new Error('Razorpay credentials are not configured');
  }
  return new RazorpayGateway(keyId, keySecret, webhookSecret);
}

export const createPaymentGateway = createRazorpayGateway;
