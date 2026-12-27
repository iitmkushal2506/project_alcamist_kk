import type { PaymentGateway, PaymentGatewayName } from '@alcamist/shared';
import { createCashfreeGateway, hasCashfreeEnv } from './cashfree';
import { createRazorpayGateway, hasRazorpayEnv } from './razorpay';

/**
 * Selects the active payment gateway via PAYMENT_GATEWAY env var.
 * Defaults to 'razorpay'; set PAYMENT_GATEWAY=cashfree to switch to dormant Cashfree code.
 */
export function getActivePaymentGatewayName(): PaymentGatewayName {
  return process.env.PAYMENT_GATEWAY?.trim().toLowerCase() === 'cashfree'
    ? 'cashfree'
    : 'razorpay';
}

export function hasActiveGatewayEnv(): boolean {
  return getActivePaymentGatewayName() === 'cashfree' ? hasCashfreeEnv() : hasRazorpayEnv();
}

export function getActivePaymentGateway(): PaymentGateway {
  return getActivePaymentGatewayName() === 'cashfree'
    ? createCashfreeGateway()
    : createRazorpayGateway();
}
