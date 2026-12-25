import type { PaymentGatewayName } from '../types/database';

export interface CreateGatewayOrderInput {
  orderNumber: string;
  amountPaise: number;
  currency: 'INR';
  customerName?: string;
  customerPhone?: string;
  returnUrl?: string;
  notifyUrl?: string;
  notes?: Record<string, string>;
}

export interface GatewayOrderResult {
  gateway: PaymentGatewayName;
  gatewayOrderId: string;
  amountPaise: number;
  currency: 'INR';
  publicCheckoutKey: string;
  /** Cashfree JS SDK v3 session token (present when gateway === 'cashfree'). */
  paymentSessionId?: string;
  /** Cashfree checkout mode (present when gateway === 'cashfree'). */
  checkoutMode?: 'sandbox' | 'production';
  /** Provider-internal order reference (e.g. Cashfree cf_order_id). */
  providerReferenceId?: string;
}

export interface VerifyPaymentSignatureInput {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  signature: string;
}

export interface GatewayPaymentAttempt {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  status: 'SUCCESS' | 'FAILED' | 'USER_DROPPED' | 'PENDING' | 'NOT_ATTEMPTED' | 'CANCELLED' | 'UNKNOWN';
  amountPaise: number;
  currency: string;
  message?: string;
}

/**
 * Payment gateway abstraction so Cashfree (default) and Razorpay (dormant)
 * can be switched via PAYMENT_GATEWAY without rewriting checkout routes.
 */
export interface PaymentGateway {
  readonly name: PaymentGatewayName;
  createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrderResult>;
  verifyWebhookSignature(rawBody: string, signatureHeader: string, timestampHeader?: string): boolean;
  verifyCheckoutSignature(input: VerifyPaymentSignatureInput): boolean;
  fetchOrderPayments?(gatewayOrderId: string): Promise<GatewayPaymentAttempt[]>;
}
