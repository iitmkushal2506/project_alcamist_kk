import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { MerchantAlertType } from '@alcamist/shared';
import { safeEqualString } from '@alcamist/shared/server';
import {
  sendMerchantOrderAlertOnce,
  sendMerchantTestAlert,
} from '@/lib/notifications/merchant-alerts';
import { enforceRateLimit, getClientIp } from '@/lib/rate-limit';
import { createServiceSupabaseClient, hasServiceRoleEnv } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0, must-revalidate',
};

const internalAlertSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('test'),
    requestId: z.string().trim().min(8).max(80),
    requestedBy: z.string().trim().email().optional(),
  }),
  z.object({
    kind: z.literal('resend_order'),
    orderId: z.string().uuid(),
    alertType: z.enum(['order_paid', 'order_needs_review', 'order_refunded']).optional(),
    requestId: z.string().trim().min(8).max(80),
    requestedBy: z.string().trim().email().optional(),
  }),
]);

function deriveAlertTypeFromPaymentStatus(paymentStatus: string): MerchantAlertType | null {
  if (paymentStatus === 'paid') return 'order_paid';
  if (paymentStatus === 'needs_review') return 'order_needs_review';
  if (paymentStatus === 'refunded' || paymentStatus === 'refund_pending') return 'order_refunded';
  return null;
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = await enforceRateLimit(`internal-alerts:${ip}`, 60, 10);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many alert requests. Please wait a minute and try again.' },
      { status: 429, headers: NO_STORE_HEADERS },
    );
  }

  const configuredSecret = process.env.INTERNAL_ALERT_SECRET?.trim() ?? '';
  if (configuredSecret.length < 32 || !hasServiceRoleEnv()) {
    return NextResponse.json(
      { error: 'Internal alert endpoint is not configured.' },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  const providedSecret = request.headers.get('x-internal-alert-secret')?.trim() ?? '';
  if (!providedSecret || !safeEqualString(providedSecret, configuredSecret)) {
    return NextResponse.json(
      { error: 'Unauthorized.' },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = internalAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid alert request payload.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const supabase = createServiceSupabaseClient();

  if (parsed.data.kind === 'test') {
    const result = await sendMerchantTestAlert(supabase, {
      requestId: parsed.data.requestId,
      requestedBy: parsed.data.requestedBy,
    });
    const status = result.sent ? 'sent' : result.skippedReason ? 'skipped' : 'failed';
    return NextResponse.json(
      {
        ok: result.sent,
        status,
        alertType: 'test_alert',
        channel: result.channel,
        provider: result.provider,
        messageId: result.messageId ?? null,
        skippedReason: result.skippedReason ?? null,
        error: result.error ?? null,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  // kind === 'resend_order'
  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .select('id, order_number, payment_status, needs_review_reason')
    .eq('id', parsed.data.orderId)
    .maybeSingle();

  if (orderErr || !order) {
    return NextResponse.json(
      { error: 'Order not found.' },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const alertType = parsed.data.alertType ?? deriveAlertTypeFromPaymentStatus(order.payment_status);
  if (!alertType) {
    return NextResponse.json(
      { error: 'Cannot resend merchant alert for an unpaid order.' },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const result = await sendMerchantOrderAlertOnce(supabase, {
    orderId: order.id,
    orderNumber: order.order_number,
    alertType,
    reason:
      alertType === 'order_needs_review'
        ? (order.needs_review_reason ?? 'Manual resend requested from admin')
        : undefined,
    idempotencySuffix: `resend:${parsed.data.requestId}`,
  });

  const status = result.sent ? 'sent' : result.skippedReason ? 'skipped' : 'failed';
  return NextResponse.json(
    {
      ok: result.sent,
      status,
      alertType,
      orderNumber: order.order_number,
      channel: result.channel,
      provider: result.provider,
      messageId: result.messageId ?? null,
      skippedReason: result.skippedReason ?? null,
      error: result.error ?? null,
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
