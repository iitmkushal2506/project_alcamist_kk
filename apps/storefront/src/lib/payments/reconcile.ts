import type { PaymentGateway, PaymentStatus } from '@alcamist/shared';
import { sha256Hex } from '@alcamist/shared/server';
import { sendMerchantOrderAlertOnce } from '@/lib/notifications/merchant-alerts';
import { createServiceSupabaseClient } from '@/lib/supabase/server';

export async function notifyOrderOutcome(
  supabase: ReturnType<typeof createServiceSupabaseClient>,
  result: { status?: string; order_id?: string; order_number?: string },
): Promise<void> {
  if (!result.order_id || !result.order_number) return;

  if (result.status === 'paid') {
    await sendMerchantOrderAlertOnce(supabase, {
      orderId: result.order_id,
      orderNumber: result.order_number,
      alertType: 'order_paid',
    });
  } else if (result.status === 'insufficient_stock' || result.status === 'amount_mismatch') {
    await sendMerchantOrderAlertOnce(supabase, {
      orderId: result.order_id,
      orderNumber: result.order_number,
      alertType: 'order_needs_review',
      reason: `Flagged during payment capture: ${result.status.replace('_', ' ')}`,
    });
  } else if (result.status === 'refunded') {
    await sendMerchantOrderAlertOnce(supabase, {
      orderId: result.order_id,
      orderNumber: result.order_number,
      alertType: 'order_refunded',
    });
  }
}

/**
 * Authoritatively confirms a payment gateway order by querying its server API
 * and applying the exact same idempotent atomic RPCs used by webhooks.
 * Never trusts browser redirects or modal close events alone.
 */
export async function reconcileGatewayOrder(
  supabase: ReturnType<typeof createServiceSupabaseClient>,
  gateway: PaymentGateway,
  gatewayOrderId: string,
  currentStatus: PaymentStatus,
): Promise<{ paymentStatus: PaymentStatus; gatewayPaymentId?: string; message?: string }> {
  if (
    currentStatus === 'paid' ||
    currentStatus === 'needs_review' ||
    currentStatus === 'refund_pending' ||
    currentStatus === 'refunded'
  ) {
    return { paymentStatus: currentStatus };
  }

  if (!gateway.fetchOrderPayments) {
    return { paymentStatus: currentStatus };
  }

  const attempts = await gateway.fetchOrderPayments(gatewayOrderId);
  if (attempts.length === 0) {
    return {
      paymentStatus: currentStatus,
      message: 'No payment attempt received yet.',
    };
  }

  const successAttempt = attempts.find((a) => a.status === 'SUCCESS' && a.gatewayPaymentId);
  if (successAttempt) {
    const eventId = `reconcile:${successAttempt.gatewayPaymentId}:success`;
    const payloadHash = sha256Hex(JSON.stringify(successAttempt));

    const { data, error } = await supabase.rpc('process_order_payment', {
      p_provider: gateway.name,
      p_event_id: eventId,
      p_event_type: 'PAYMENT_SUCCESS_RECONCILED',
      p_payload_sha256: payloadHash,
      p_gateway_order_id: gatewayOrderId,
      p_gateway_payment_id: successAttempt.gatewayPaymentId,
      p_amount_paise: successAttempt.amountPaise,
      p_currency: successAttempt.currency,
    });

    if (error) {
      throw new Error(`Reconcile payment RPC failed: ${error.message}`);
    }

    const result = (data ?? {}) as { status?: string; order_id?: string; order_number?: string };
    await notifyOrderOutcome(supabase, result);

    const { data: refreshed } = await supabase
      .from('orders')
      .select('payment_status, gateway_payment_id')
      .eq('gateway_order_id', gatewayOrderId)
      .maybeSingle();

    return {
      paymentStatus: (refreshed?.payment_status as PaymentStatus) ?? currentStatus,
      gatewayPaymentId: refreshed?.gateway_payment_id ?? successAttempt.gatewayPaymentId,
    };
  }

  const pendingAttempt = attempts.find((a) => a.status === 'PENDING');
  if (pendingAttempt) {
    return {
      paymentStatus: 'pending',
      gatewayPaymentId: pendingAttempt.gatewayPaymentId || undefined,
      message: pendingAttempt.message ?? 'Your payment is still being confirmed by the bank.',
    };
  }

  const failedAttempt = attempts.find((a) => a.status === 'FAILED');
  if (failedAttempt) {
    const eventId = `reconcile:${failedAttempt.gatewayPaymentId || gatewayOrderId}:failed`;
    const payloadHash = sha256Hex(JSON.stringify(failedAttempt));
    await supabase.rpc('mark_order_payment_failed', {
      p_provider: gateway.name,
      p_event_id: eventId,
      p_event_type: 'PAYMENT_FAILED_RECONCILED',
      p_payload_sha256: payloadHash,
      p_gateway_order_id: gatewayOrderId,
      p_gateway_payment_id: failedAttempt.gatewayPaymentId || null,
      p_reason: failedAttempt.message ?? 'Payment failed at gateway.',
      p_target_status: 'failed',
    });
    return {
      paymentStatus: 'failed',
      gatewayPaymentId: failedAttempt.gatewayPaymentId || undefined,
      message: failedAttempt.message ?? 'Payment did not go through.',
    };
  }

  const droppedAttempt = attempts.find(
    (a) => a.status === 'USER_DROPPED' || a.status === 'CANCELLED',
  );
  if (droppedAttempt) {
    const eventId = `reconcile:${droppedAttempt.gatewayPaymentId || gatewayOrderId}:abandoned`;
    const payloadHash = sha256Hex(JSON.stringify(droppedAttempt));
    await supabase.rpc('mark_order_payment_failed', {
      p_provider: gateway.name,
      p_event_id: eventId,
      p_event_type: 'PAYMENT_USER_DROPPED_RECONCILED',
      p_payload_sha256: payloadHash,
      p_gateway_order_id: gatewayOrderId,
      p_gateway_payment_id: droppedAttempt.gatewayPaymentId || null,
      p_reason: droppedAttempt.message ?? 'Checkout window closed before completing payment.',
      p_target_status: 'abandoned',
    });
    return {
      paymentStatus: 'abandoned',
      gatewayPaymentId: droppedAttempt.gatewayPaymentId || undefined,
      message: 'Payment window was closed before completion.',
    };
  }

  return { paymentStatus: currentStatus };
}
