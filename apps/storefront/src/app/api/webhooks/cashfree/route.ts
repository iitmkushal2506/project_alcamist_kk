import { NextResponse } from 'next/server';
import { sha256Hex } from '@alcamist/shared/server';
import { createCashfreeGateway, hasCashfreeEnv } from '@/lib/payments/cashfree';
import { notifyOrderOutcome } from '@/lib/payments/reconcile';
import { createServiceSupabaseClient, hasServiceRoleEnv } from '@/lib/supabase/server';

interface CashfreeWebhookPayload {
  type?: string;
  event_time?: string;
  data?: {
    order?: {
      order_id?: string;
      order_amount?: number;
      order_currency?: string;
    };
    payment?: {
      cf_payment_id?: string | number;
      payment_status?: string;
      payment_amount?: number;
      payment_currency?: string;
      payment_message?: string;
    };
    refund?: {
      cf_refund_id?: string | number;
      cf_payment_id?: string | number;
      refund_id?: string;
      order_id?: string;
      refund_amount?: number;
      refund_currency?: string;
      refund_status?: string;
      status_description?: string;
    };
  };
}

export async function POST(request: Request) {
  if (!hasCashfreeEnv() || !hasServiceRoleEnv()) {
    return NextResponse.json({ error: 'Webhook endpoint is not configured.' }, { status: 503 });
  }

  // Read RAW request body string before parsing JSON (critical for exact HMAC-SHA256 Base64 check)
  const rawBody = await request.text();
  const signature = request.headers.get('x-webhook-signature') ?? '';
  const timestamp = request.headers.get('x-webhook-timestamp') ?? '';

  const gateway = createCashfreeGateway();
  if (!gateway.verifyWebhookSignature(rawBody, signature, timestamp)) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 });
  }

  let event: CashfreeWebhookPayload;
  try {
    event = JSON.parse(rawBody) as CashfreeWebhookPayload;
  } catch {
    return NextResponse.json({ error: 'Malformed webhook JSON.' }, { status: 400 });
  }

  const eventType = event.type ?? 'unknown';
  const payloadHash = sha256Hex(rawBody);
  const idempotencySeed =
    request.headers.get('x-idempotency-key')?.trim() ||
    (event.data?.payment?.cf_payment_id !== undefined
      ? `${eventType}:${String(event.data.payment.cf_payment_id)}`
      : event.data?.refund?.cf_refund_id !== undefined
        ? `${eventType}:${String(event.data.refund.cf_refund_id)}:${event.data.refund.refund_status ?? ''}`
        : `${eventType}:${payloadHash}`);

  const supabase = createServiceSupabaseClient();

  if (eventType === 'PAYMENT_SUCCESS_WEBHOOK') {
    const order = event.data?.order;
    const payment = event.data?.payment;
    const gatewayOrderId = order?.order_id ?? '';
    const gatewayPaymentId =
      payment?.cf_payment_id !== undefined ? String(payment.cf_payment_id) : '';
    const rawAmount = payment?.payment_amount ?? order?.order_amount;
    const amountPaise =
      typeof rawAmount === 'number' && Number.isFinite(rawAmount)
        ? Math.round(rawAmount * 100)
        : -1;
    const currency = (payment?.payment_currency ?? order?.order_currency ?? '').toUpperCase();

    if (!gatewayOrderId || !gatewayPaymentId || amountPaise < 0 || !currency) {
      return NextResponse.json({ error: 'Incomplete capture payload.' }, { status: 400 });
    }

    const { data, error } = await supabase.rpc('process_order_payment', {
      p_provider: 'cashfree',
      p_event_id: idempotencySeed,
      p_event_type: eventType,
      p_payload_sha256: payloadHash,
      p_gateway_order_id: gatewayOrderId,
      p_gateway_payment_id: gatewayPaymentId,
      p_amount_paise: amountPaise,
      p_currency: currency,
    });

    if (error) {
      console.error('[cashfree-webhook] RPC error:', error.message);
      return NextResponse.json({ error: 'Payment processing failed.' }, { status: 500 });
    }

    const result = (data ?? {}) as { status?: string; order_id?: string; order_number?: string };
    await notifyOrderOutcome(supabase, result);

    return NextResponse.json({ ok: true, result });
  }

  if (eventType === 'PAYMENT_FAILED_WEBHOOK' || eventType === 'PAYMENT_USER_DROPPED_WEBHOOK') {
    const gatewayOrderId = event.data?.order?.order_id ?? '';
    const payment = event.data?.payment;
    if (!gatewayOrderId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const targetStatus =
      eventType === 'PAYMENT_USER_DROPPED_WEBHOOK' ? 'abandoned' : 'failed';
    const gatewayPaymentId =
      payment?.cf_payment_id !== undefined ? String(payment.cf_payment_id) : null;
    const reason =
      payment?.payment_message ??
      (targetStatus === 'abandoned'
        ? 'Customer closed the payment window before completing payment.'
        : 'Payment failed at gateway.');

    const { data, error } = await supabase.rpc('mark_order_payment_failed', {
      p_provider: 'cashfree',
      p_event_id: idempotencySeed,
      p_event_type: eventType,
      p_payload_sha256: payloadHash,
      p_gateway_order_id: gatewayOrderId,
      p_gateway_payment_id: gatewayPaymentId,
      p_reason: reason,
      p_target_status: targetStatus,
    });

    if (error) {
      console.error('[cashfree-webhook] Fail RPC error:', error.message);
      return NextResponse.json({ error: 'Could not record payment failure.' }, { status: 500 });
    }

    return NextResponse.json({ ok: true, result: data });
  }

  if (eventType === 'REFUND_STATUS_WEBHOOK') {
    const refund = event.data?.refund;
    const refundStatus = (refund?.refund_status ?? '').toUpperCase();
    const gatewayPaymentId =
      refund?.cf_payment_id !== undefined ? String(refund.cf_payment_id) : '';

    if (!gatewayPaymentId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    if (refundStatus === 'SUCCESS') {
      const amountPaise =
        typeof refund?.refund_amount === 'number' && Number.isFinite(refund.refund_amount)
          ? Math.round(refund.refund_amount * 100)
          : 0;

      const { data, error } = await supabase.rpc('mark_order_refunded', {
        p_provider: 'cashfree',
        p_event_id: idempotencySeed,
        p_event_type: eventType,
        p_payload_sha256: payloadHash,
        p_gateway_payment_id: gatewayPaymentId,
        p_amount_paise: amountPaise,
      });

      if (error) {
        console.error('[cashfree-webhook] Refund RPC error:', error.message);
        return NextResponse.json({ error: 'Could not record refund.' }, { status: 500 });
      }
      const result = (data ?? {}) as { status?: string; order_id?: string; order_number?: string };
      await notifyOrderOutcome(supabase, result);
      return NextResponse.json({ ok: true, result });
    }

    // Non-terminal / failed / cancelled refund update: log append-only event without marking refunded
    if (refund?.order_id) {
      const { data: orderRow } = await supabase
        .from('orders')
        .select('id, payment_status')
        .eq('gateway_order_id', refund.order_id)
        .maybeSingle();

      if (orderRow) {
        await supabase.from('order_events').insert({
          order_id: orderRow.id,
          event_type: 'refund_status_update',
          source: 'cashfree_webhook',
          status_from: orderRow.payment_status,
          status_to: orderRow.payment_status,
          message:
            refund.status_description ??
            `Refund update received (${refundStatus || 'UNKNOWN'}).`,
          event_key: `cashfree:${idempotencySeed}:refund_note`,
          metadata: {
            refund_id: refund.refund_id ?? null,
            refund_status: refundStatus || null,
            gateway_payment_id: gatewayPaymentId,
          },
        });
      }
    }

    return NextResponse.json({ ok: true, ignored: true, refundStatus });
  }

  return NextResponse.json({ ok: true, ignored: true, eventType });
}
