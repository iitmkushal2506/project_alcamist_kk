import { NextResponse } from 'next/server';
import { trackOrderLookupSchema } from '@alcamist/shared';
import { enforceRateLimit, getClientIp } from '@/lib/rate-limit';
import { createServiceSupabaseClient, hasServiceRoleEnv } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = await enforceRateLimit(`track:${ip}`, 60, 15);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many tracking lookups. Please wait a minute and try again.' },
      { status: 429 },
    );
  }

  if (!hasServiceRoleEnv()) {
    return NextResponse.json(
      {
        error: 'Order tracking is temporarily unavailable.',
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const parsed = trackOrderLookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Enter a valid order number and 10-digit Indian mobile number.' },
      { status: 400 },
    );
  }

  const supabase = createServiceSupabaseClient();

  // Single embedded query strictly matching BOTH order_number and customer_phone server-side,
  // excluding unpaid orders (pending/failed/abandoned) while allowing confirmed pre-bookings
  // ('not_required'). Returns ONLY minimal safe fields (no street address, notes, or phone).
  const { data: order, error } = await supabase
    .from('orders')
    .select(
      'order_number, is_prebooking, payment_status, fulfillment_status, awb_tracking_code, courier_name, delivery_person_name, delivery_person_phone, expected_delivery_time, shipping_city, shipping_state, subtotal_paise, discount_paise, shipping_paise, total_paise, created_at, paid_at, shipped_at, delivered_at, order_items(id, product_name_snapshot, variant_title_snapshot, sku_snapshot, quantity, line_total_paise), order_events(id, event_type, status_to, message, courier_checkpoint, courier_location, occurred_at)',
    )
    .eq('order_number', parsed.data.orderNumber)
    .eq('customer_phone', parsed.data.phone)
    .in('payment_status', ['paid', 'not_required', 'needs_review', 'refund_pending', 'refunded'])
    .order('occurred_at', { referencedTable: 'order_events', ascending: true })
    .maybeSingle();

  if (error || !order) {
    return NextResponse.json(
      { error: 'No matching order found. Check your order number and mobile number.' },
      { status: 404 },
    );
  }

  return NextResponse.json({
    order: {
      orderNumber: order.order_number,
      isPrebooking: Boolean(order.is_prebooking || order.payment_status === 'not_required'),
      paymentStatus: order.payment_status,
      fulfillmentStatus: order.fulfillment_status,
      awbTrackingCode: order.awb_tracking_code,
      courierName: order.courier_name,
      deliveryPersonName: order.delivery_person_name ?? null,
      deliveryPersonPhone: order.delivery_person_phone ?? null,
      expectedDeliveryTime: order.expected_delivery_time ?? null,
      destination: `${order.shipping_city}, ${order.shipping_state}`,
      subtotalPaise: Number(order.subtotal_paise),
      discountPaise: Number(order.discount_paise),
      shippingPaise: Number(order.shipping_paise),
      totalPaise: Number(order.total_paise),
      createdAt: order.created_at,
      paidAt: order.paid_at,
      shippedAt: order.shipped_at,
      deliveredAt: order.delivered_at,
      items: order.order_items ?? [],
      timeline: order.order_events ?? [],
    },
  });
}
