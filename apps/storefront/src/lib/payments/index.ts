import type { PaymentGateway, PaymentGatewayName } from '@alcamist/shared';
import { createCashfreeGateway, hasCashfreeEnv } from './cashfree';
import { createRazorpayGateway, hasRazorpayEnv } from './razorpay';

/**
 * Selects the active payment gateway via PAYMENT_GATEWAY env var.
 * Defaults to 'cashfree'; set PAYMENT_GATEWAY=razorpay to switch back.
 */
export function getActivePaymentGatewayName(): PaymentGatewayName {
  return process.env.PAYMENT_GATEWAY?.trim().toLowerCase() === 'razorpay'
    ? 'razorpay'
    : 'cashfree';
}

export function hasActiveGatewayEnv(): boolean {
  return getActivePaymentGatewayName() === 'razorpay' ? hasRazorpayEnv() : hasCashfreeEnv();
}

export function getActivePaymentGateway(): PaymentGateway {
  return getActivePaymentGatewayName() === 'razorpay'
    ? createRazorpayGateway()
    : createCashfreeGateway();
}
