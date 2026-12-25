import type {
  CreateGatewayOrderInput,
  GatewayOrderResult,
  PaymentGateway,
  VerifyPaymentSignatureInput,
} from '@alcamist/shared';
import { hmacSha256Hex, safeEqualString } from '@alcamist/shared/server';

export function hasRazorpayEnv(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

/**
 * Razorpay implementation of PaymentGateway.
 * Uses official Orders REST API: POST https://api.razorpay.com/v1/orders
 * Cashfree can implement the same interface without changing checkout routes.
 */
export class RazorpayGateway implements PaymentGateway {
  readonly name = 'razorpay' as const;

  constructor(
    private readonly keyId: string,
    private readonly keySecret: string,
    private readonly webhookSecret?: string,
  ) {}

  async createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrderResult> {
    const auth = Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64');

    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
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

/** Backwards-compatible alias kept dormant for Razorpay fallback. */
export const createPaymentGateway = createRazorpayGateway;
