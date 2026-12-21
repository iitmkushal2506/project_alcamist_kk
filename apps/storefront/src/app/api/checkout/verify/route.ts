import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createPaymentGateway, hasRazorpayEnv } from '@/lib/payments/razorpay';
import { enforceRateLimit, getClientIp } from '@/lib/rate-limit';
import { createServiceSupabaseClient, hasServiceRoleEnv } from '@/lib/supabase/server';

const verifySchema = z.object({
  orderNumber: z.string().min(6).max(40),
  gatewayOrderId: z.string().min(6),
  gatewayPaymentId: z.string().min(6),
  signature: z.string().min(10),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = await enforceRateLimit(`verify:${ip}`, 60, 20);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  }

  if (!hasRazorpayEnv() || !hasServiceRoleEnv()) {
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

  const gateway = createPaymentGateway();
  const valid = gateway.verifyCheckoutSignature({
    gatewayOrderId: parsed.data.gatewayOrderId,
    gatewayPaymentId: parsed.data.gatewayPaymentId,
    signature: parsed.data.signature,
  });

  if (!valid) {
    return NextResponse.json({ error: 'Invalid payment signature.' }, { status: 400 });
  }

  const supabase = createServiceSupabaseClient();
  const { data: order } = await supabase
    .from('orders')
    .select('order_number, payment_status, gateway_order_id')
    .eq('order_number', parsed.data.orderNumber.toUpperCase())
    .maybeSingle();

  if (!order || order.gateway_order_id !== parsed.data.gatewayOrderId) {
    return NextResponse.json({ error: 'Order reference mismatch.' }, { status: 404 });
  }

  // Webhook performs authoritative atomic capture & stock decrement.
  return NextResponse.json({
    verified: true,
    orderNumber: order.order_number,
    paymentStatus: order.payment_status,
    trackingPath: `/track-order?order=${encodeURIComponent(order.order_number)}`,
  });
}
