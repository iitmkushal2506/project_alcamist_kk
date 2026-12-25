import type {
  CreateGatewayOrderInput,
  GatewayOrderResult,
  GatewayPaymentAttempt,
  PaymentGateway,
} from '@alcamist/shared';
import { hmacSha256Base64, safeEqualString } from '@alcamist/shared/server';

export type CashfreeMode = 'sandbox' | 'production';

export const CASHFREE_DEFAULT_API_VERSION = '2025-01-01';

export function getCashfreeMode(): CashfreeMode {
  return process.env.CASHFREE_ENV?.trim().toLowerCase() === 'production'
    ? 'production'
    : 'sandbox';
}

export function getCashfreeBaseUrl(mode: CashfreeMode = getCashfreeMode()): string {
  return mode === 'production'
    ? 'https://api.cashfree.com/pg'
    : 'https://sandbox.cashfree.com/pg';
}

export function hasCashfreeEnv(): boolean {
  return Boolean(process.env.CASHFREE_APP_ID?.trim() && process.env.CASHFREE_SECRET_KEY?.trim());
}

/**
 * Cashfree Payment Gateway adapter implementing PaymentGateway.
 * Docs:
 *  - POST {base}/orders
 *  - GET  {base}/orders/{order_id}/payments
 *  - Headers: x-client-id, x-client-secret, x-api-version
 *  - Webhook verification: Base64(HMAC-SHA256(x-webhook-timestamp + rawBody, clientSecret))
 */
export class CashfreeGateway implements PaymentGateway {
  readonly name = 'cashfree' as const;

  constructor(
    private readonly appId: string,
    private readonly secretKey: string,
    private readonly mode: CashfreeMode = 'sandbox',
    private readonly apiVersion: string = CASHFREE_DEFAULT_API_VERSION,
  ) {}

  private authHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'x-api-version': this.apiVersion,
      'x-client-id': this.appId,
      'x-client-secret': this.secretKey,
    };
  }

  async createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrderResult> {
    const baseUrl = getCashfreeBaseUrl(this.mode);
    const amountRupees = Number((input.amountPaise / 100).toFixed(2));
    const safeCustomerId = (input.customerPhone ?? input.orderNumber)
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 45);

    const payload: Record<string, unknown> = {
      order_id: input.orderNumber,
      order_amount: amountRupees,
      order_currency: input.currency,
      customer_details: {
        customer_id: safeCustomerId || input.orderNumber,
        customer_phone: input.customerPhone ?? '',
        customer_name: input.customerName ?? 'ALUMIST Customer',
      },
    };

    if (input.returnUrl || input.notifyUrl) {
      const orderMeta: Record<string, string> = {};
      if (input.returnUrl) orderMeta.return_url = input.returnUrl;
      if (input.notifyUrl) orderMeta.notify_url = input.notifyUrl;
      payload.order_meta = orderMeta;
    }

    if (input.notes && Object.keys(input.notes).length > 0) {
      payload.order_tags = input.notes;
    }

    const response = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: this.authHeaders(),
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'unknown_error');
      throw new Error(`Cashfree order creation failed (${response.status}): ${errorText}`);
    }

    const data = (await response.json()) as {
      cf_order_id?: string | number;
      order_id: string;
      order_amount: number;
      order_currency: string;
      payment_session_id: string;
    };

    if (!data.order_id || !data.payment_session_id) {
      throw new Error('Cashfree response missing order_id or payment_session_id');
    }

    return {
      gateway: 'cashfree',
      // Store merchant order_id (echoed back in webhooks & GET /orders/{order_id}/payments)
      gatewayOrderId: data.order_id,
      amountPaise: Math.round(Number(data.order_amount) * 100),
      currency: 'INR',
      publicCheckoutKey: this.mode,
      paymentSessionId: data.payment_session_id,
      checkoutMode: this.mode,
      providerReferenceId: data.cf_order_id !== undefined ? String(data.cf_order_id) : undefined,
    };
  }

  /**
   * Verifies Cashfree webhook HMAC-SHA256 Base64 signature over (timestamp + rawBody).
   * Always pass the exact raw request text (never re-serialized JSON).
   */
  verifyWebhookSignature(rawBody: string, signatureHeader: string, timestampHeader?: string): boolean {
    if (!signatureHeader || !timestampHeader) return false;
    const signedPayload = `${timestampHeader}${rawBody}`;
    const expected = hmacSha256Base64(signedPayload, this.secretKey);
    return safeEqualString(expected, signatureHeader.trim());
  }

  /**
   * Cashfree does not send a browser-side HMAC signature on modal completion/redirect.
   * Always confirm order payments server-side via fetchOrderPayments() + webhooks.
   */
  verifyCheckoutSignature(): boolean {
    return false;
  }

  async fetchOrderPayments(gatewayOrderId: string): Promise<GatewayPaymentAttempt[]> {
    const baseUrl = getCashfreeBaseUrl(this.mode);
    const response = await fetch(
      `${baseUrl}/orders/${encodeURIComponent(gatewayOrderId)}/payments`,
      {
        method: 'GET',
        headers: this.authHeaders(),
        cache: 'no-store',
      },
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'unknown_error');
      throw new Error(`Cashfree fetch payments failed (${response.status}): ${errorText}`);
    }

    const data = (await response.json()) as Array<{
      cf_payment_id?: string | number;
      order_id?: string;
      payment_status?: string;
      payment_amount?: number;
      payment_currency?: string;
      payment_message?: string;
    }>;

    if (!Array.isArray(data)) return [];

    return data.map((attempt) => {
      const rawStatus = (attempt.payment_status ?? '').toUpperCase();
      let status: GatewayPaymentAttempt['status'] = 'UNKNOWN';
      if (rawStatus === 'SUCCESS') status = 'SUCCESS';
      else if (rawStatus === 'FAILED') status = 'FAILED';
      else if (rawStatus === 'USER_DROPPED') status = 'USER_DROPPED';
      else if (rawStatus === 'PENDING') status = 'PENDING';
      else if (rawStatus === 'NOT_ATTEMPTED') status = 'NOT_ATTEMPTED';
      else if (rawStatus === 'CANCELLED') status = 'CANCELLED';

      return {
        gatewayOrderId: attempt.order_id ?? gatewayOrderId,
        gatewayPaymentId:
          attempt.cf_payment_id !== undefined ? String(attempt.cf_payment_id) : '',
        status,
        amountPaise: Math.round(Number(attempt.payment_amount ?? 0) * 100),
        currency: (attempt.payment_currency ?? 'INR').toUpperCase(),
        message: attempt.payment_message,
      };
    });
  }
}

export function createCashfreeGateway(): CashfreeGateway {
  const appId = process.env.CASHFREE_APP_ID?.trim();
  const secretKey = process.env.CASHFREE_SECRET_KEY?.trim();
  const mode = getCashfreeMode();
  const apiVersion = process.env.CASHFREE_API_VERSION?.trim() || CASHFREE_DEFAULT_API_VERSION;

  if (!appId || !secretKey) {
    throw new Error('Cashfree credentials are not configured');
  }
  return new CashfreeGateway(appId, secretKey, mode, apiVersion);
}
