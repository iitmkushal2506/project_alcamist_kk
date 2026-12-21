import { NextResponse } from 'next/server';
import { sha256Hex } from '@alcamist/shared/server';
import { createNotificationProvider } from '@/lib/notifications/telegram';
import { createPaymentGateway, hasRazorpayEnv } from '@/lib/payments/razorpay';
import { createServiceSupabaseClient, hasServiceRoleEnv } from '@/lib/supabase/server';

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        error_description?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
        amount_paid?: number;
        currency?: string;
      };
    };
    refund?: {
      entity?: {
        id?: string;
        payment_id?: string;
        amount?: number;
      };
    };
  };
}

export async function POST(request: Request) {
  if (!hasRazorpayEnv() || !hasServiceRoleEnv() || !process.env.RAZORPAY_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Webhook endpoint is not configured.' }, { status: 503 });
  }

  // Read RAW request body for HMAC-SHA256 verification (never re-stringify!)
  const rawBody = await request.text();
  const signature = request.headers.get('x-razorpay-signature') ?? '';

  const gateway = createPaymentGateway();
  if (!gateway.verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 });
  }

  let event: RazorpayWebhookPayload;
  try {
    event = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: 'Malformed webhook JSON.' }, { status: 400 });
  }

  const eventType = event.event ?? 'unknown';
  const payloadHash = sha256Hex(rawBody);
  const eventId =
    request.headers.get('x-razorpay-event-id')?.trim() || `${eventType}:${payloadHash}`;

  const supabase = createServiceSupabaseClient();

  if (eventType === 'payment.captured' || eventType === 'order.paid') {
    const payment = event.payload?.payment?.entity;
    const orderEntity = event.payload?.order?.entity;
    const gatewayOrderId = payment?.order_id ?? orderEntity?.id ?? '';
    const gatewayPaymentId = payment?.id ?? '';
    const amountPaise = payment?.amount ?? orderEntity?.amount_paid ?? -1;
    const currency = payment?.currency ?? orderEntity?.currency ?? '';

    if (!gatewayOrderId || !gatewayPaymentId || amountPaise < 0 || !currency) {
      return NextResponse.json({ error: 'Incomplete capture payload.' }, { status: 400 });
    }

    const { data, error } = await supabase.rpc('process_order_payment', {
      p_provider: 'razorpay',
      p_event_id: eventId,
      p_event_type: eventType,
      p_payload_sha256: payloadHash,
      p_gateway_order_id: gatewayOrderId,
      p_gateway_payment_id: gatewayPaymentId,
      p_amount_paise: amountPaise,
      p_currency: currency,
    });

    if (error) {
      console.error('[razorpay-webhook] RPC error:', error.message);
      return NextResponse.json({ error: 'Payment processing failed.' }, { status: 500 });
    }

    const result = (data ?? {}) as { status?: string; order_id?: string; order_number?: string };

    // Best-effort merchant alert (never rolls back order if Telegram fails)
    if (result.order_id && result.order_number) {
      try {
        const notifier = createNotificationProvider();
        const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://alcamist.in';

        if (result.status === 'paid') {
          const { data: orderRow } = await supabase
            .from('orders')
            .select('customer_name, customer_phone, total_paise, shipping_city, shipping_state, order_items(quantity)')
            .eq('id', result.order_id)
            .maybeSingle();

          if (orderRow) {
            const items = (orderRow.order_items ?? []) as Array<{ quantity: number }>;
            const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
            await notifier.sendOrderPaidAlert({
              orderNumber: result.order_number,
              customerName: orderRow.customer_name,
              customerPhone: orderRow.customer_phone,
              totalPaise: Number(orderRow.total_paise),
              itemCount,
              city: orderRow.shipping_city,
              state: orderRow.shipping_state,
              trackingUrl: `${siteUrl}/track-order?order=${encodeURIComponent(result.order_number)}`,
            });
          }
        } else if (result.status === 'insufficient_stock' || result.status === 'amount_mismatch') {
          await notifier.sendMerchantAlert({
            title: `Action Required: ${result.status.replace('_', ' ')}`,
            orderNumber: result.order_number,
            message: 'Order flagged as needs_review. Open the admin dashboard to inspect and refund if needed.',
          });
        }
      } catch (notifyErr) {
        console.error('[razorpay-webhook] Notification failed (ignored):', notifyErr);
      }
    }

    return NextResponse.json({ ok: true, result });
  }

  if (eventType === 'payment.failed') {
    const payment = event.payload?.payment?.entity;
    const gatewayOrderId = payment?.order_id ?? '';
    if (!gatewayOrderId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const { data, error } = await supabase.rpc('mark_order_payment_failed', {
      p_provider: 'razorpay',
      p_event_id: eventId,
      p_event_type: eventType,
      p_payload_sha256: payloadHash,
      p_gateway_order_id: gatewayOrderId,
      p_gateway_payment_id: payment?.id ?? null,
      p_reason: payment?.error_description ?? 'Payment failed at gateway.',
      p_target_status: 'failed',
    });

    if (error) {
      console.error('[razorpay-webhook] Fail RPC error:', error.message);
      return NextResponse.json({ error: 'Could not record payment failure.' }, { status: 500 });
    }
    return NextResponse.json({ ok: true, result: data });
  }

  if (eventType === 'refund.processed') {
    const refund = event.payload?.refund?.entity;
    if (!refund?.payment_id) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const { data, error } = await supabase.rpc('mark_order_refunded', {
      p_provider: 'razorpay',
      p_event_id: eventId,
      p_event_type: eventType,
      p_payload_sha256: payloadHash,
      p_gateway_payment_id: refund.payment_id,
      p_amount_paise: refund.amount ?? 0,
    });

    if (error) {
      console.error('[razorpay-webhook] Refund RPC error:', error.message);
      return NextResponse.json({ error: 'Could not record refund.' }, { status: 500 });
    }
    return NextResponse.json({ ok: true, result: data });
  }

  return NextResponse.json({ ok: true, ignored: true, eventType });
}
