import type { PaymentGatewayName } from '../types/database';

export interface CreateGatewayOrderInput {
  orderNumber: string;
  amountPaise: number;
  currency: 'INR';
  notes?: Record<string, string>;
}

export interface GatewayOrderResult {
  gateway: PaymentGatewayName;
  gatewayOrderId: string;
  amountPaise: number;
  currency: 'INR';
  publicCheckoutKey: string;
}

export interface VerifyPaymentSignatureInput {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  signature: string;
}

/**
 * Payment gateway abstraction so Cashfree can be added later without
 * rewriting checkout routes.
 */
export interface PaymentGateway {
  readonly name: PaymentGatewayName;
  createOrder(input: CreateGatewayOrderInput): Promise<GatewayOrderResult>;
  verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean;
  verifyCheckoutSignature(input: VerifyPaymentSignatureInput): boolean;
}
