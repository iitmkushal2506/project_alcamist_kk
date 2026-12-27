import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getActivePaymentGateway, hasActiveGatewayEnv } from '@/lib/payments';
import { reconcileGatewayOrder } from '@/lib/payments/reconcile';
import { createRazorpayGateway, hasRazorpayEnv } from '@/lib/payments/razorpay';
import { enforceRateLimit, getClientIp } from '@/lib/rate-limit';
import { createServiceSupabaseClient, hasServiceRoleEnv } from '@/lib/supabase/server';

const verifySchema = z.object({
  orderNumber: z.string().min(6).max(45),
  gateway: z.enum(['cashfree', 'razorpay']).optional(),
  gatewayOrderId: z.string().min(6).max(80).optional(),
  gatewayPaymentId: z.string().min(1).max(80).optional(),
  signature: z.string().min(10).optional(),
});

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = await enforceRateLimit(`verify:${ip}`, 60, 20);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  }

  if (!hasServiceRoleEnv() || !hasActiveGatewayEnv()) {
    return NextResponse.json({ error: 'Payment verification is not configured.' }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Missing payment verification fields.' }, { status: 400 });
  }

  const supabase = createServiceSupabaseClient();
  const { data: order } = await supabase
    .from('orders')
    .select('order_number, payment_gateway, payment_status, gateway_order_id')
    .eq('order_number', parsed.data.orderNumber.toUpperCase())
    .maybeSingle();

  if (!order || !order.gateway_order_id) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  if (parsed.data.gatewayOrderId && order.gateway_order_id !== parsed.data.gatewayOrderId) {
    return NextResponse.json({ error: 'Order reference mismatch.' }, { status: 404 });
  }

  if (order.payment_gateway === 'razorpay') {
    if (!hasRazorpayEnv()) {
      return NextResponse.json({ error: 'Payment verification is not configured.' }, { status: 503 });
    }
    if (!parsed.data.gatewayPaymentId || !parsed.data.signature) {
      return NextResponse.json({ error: 'Missing payment signature.' }, { status: 400 });
    }
    const rzp = createRazorpayGateway();
    const valid = rzp.verifyCheckoutSignature({
      gatewayOrderId: order.gateway_order_id,
      gatewayPaymentId: parsed.data.gatewayPaymentId,
      signature: parsed.data.signature,
    });
    if (!valid) {
      return NextResponse.json({ error: 'Invalid payment signature.' }, { status: 400 });
    }

    // Reconcile authoritatively against Razorpay's API (idempotent with webhook)
    let paymentStatus = order.payment_status;
    try {
      const reconciled = await reconcileGatewayOrder(
        supabase,
        rzp,
        order.gateway_order_id,
        order.payment_status,
      );
      paymentStatus = reconciled.paymentStatus;
    } catch (err) {
      // Do not fail a signature-verified checkout if the follow-up API read transiently fails;
      // the webhook will finalize the order authoritatively.
      console.error('[verify] Razorpay reconciliation deferred to webhook:', err);
    }

    return NextResponse.json({
      verified: true,
      orderNumber: order.order_number,
      paymentStatus,
      trackingPath: `/track-order?order=${encodeURIComponent(order.order_number)}`,
    });
  }

  // Dormant Cashfree path: confirm server-side via PG API
  try {
    const gateway = getActivePaymentGateway();
    const result = await reconcileGatewayOrder(
      supabase,
      gateway,
      order.gateway_order_id,
      order.payment_status,
    );

    const confirmed = result.paymentStatus === 'paid' || result.paymentStatus === 'needs_review';
    return NextResponse.json({
      verified: confirmed,
      orderNumber: order.order_number,
      paymentStatus: result.paymentStatus,
      message: result.message,
      trackingPath: `/track-order?order=${encodeURIComponent(order.order_number)}`,
    });
  } catch (err) {
    console.error('[verify] Payment reconciliation failed:', err);
    return NextResponse.json(
      {
        verified: false,
        orderNumber: order.order_number,
        paymentStatus: order.payment_status,
        error: 'Could not confirm payment status right now. Please check the Track Order page in a moment.',
      },
      { status: 502 },
    );
  }
}
