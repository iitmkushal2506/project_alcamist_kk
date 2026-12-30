import { NextResponse } from 'next/server';
import { type OrderItemRow, type OrderRow } from '@alcamist/shared';
import { createAdminServiceClient, requireAdminOrThrow } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** Neutralize spreadsheet formula injection and escape RFC-4180 CSV fields. */
function csvCell(raw: unknown): string {
  let str = raw === null || raw === undefined ? '' : String(raw);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replaceAll('"', '""')}"`;
}

export async function GET(request: Request) {
  try {
    await requireAdminOrThrow();
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const tab = searchParams.get('tab');

  const supabase = createAdminServiceClient();
  let query = supabase
    .from('orders')
    .select(
      'order_number, is_prebooking, created_at, paid_at, payment_status, payment_gateway, fulfillment_status, customer_name, customer_phone, shipping_address_line1, shipping_address_line2, shipping_city, shipping_state, shipping_pincode, subtotal_paise, discount_paise, shipping_paise, total_paise, gateway_payment_id, delivery_person_name, delivery_person_phone, expected_delivery_time, order_items(product_name_snapshot, variant_title_snapshot, quantity)',
    )
    .order('created_at', { ascending: false })
    .limit(500);

  if (tab === 'active') {
    query = query.in('payment_status', ['paid', 'not_required']);
  } else if (tab === 'other') {
    query = query.not('payment_status', 'in', '(paid,not_required)');
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: 'Could not export orders.' }, { status: 500 });
  }

  type ExportOrder = Pick<
    OrderRow,
    | 'order_number'
    | 'is_prebooking'
    | 'created_at'
    | 'paid_at'
    | 'payment_status'
    | 'payment_gateway'
    | 'fulfillment_status'
    | 'customer_name'
    | 'customer_phone'
    | 'shipping_address_line1'
    | 'shipping_address_line2'
    | 'shipping_city'
    | 'shipping_state'
    | 'shipping_pincode'
    | 'subtotal_paise'
    | 'discount_paise'
    | 'shipping_paise'
    | 'total_paise'
    | 'gateway_payment_id'
    | 'delivery_person_name'
    | 'delivery_person_phone'
    | 'expected_delivery_time'
  > & {
    order_items?: Array<
      Pick<OrderItemRow, 'product_name_snapshot' | 'variant_title_snapshot' | 'quantity'>
    >;
  };

  const rows = (data ?? []) as unknown as ExportOrder[];

  const headers = [
    'Order Number',
    'Created At',
    'Paid At',
    'Payment Status',
    'Order Type',
    'Gateway',
    'Fulfillment Status',
    'Customer Name',
    'Phone',
    'Address Line 1',
    'Address Line 2',
    'City',
    'State',
    'PIN Code',
    'Items',
    'Subtotal (INR)',
    'Discount (INR)',
    'Delivery (INR)',
    'Total (INR)',
    'Payment ID',
    'Delivery Person',
    'Delivery Phone',
    'Expected Delivery',
  ];

  const lines = [headers.map(csvCell).join(',')];
  for (const r of rows) {
    const itemsText = (r.order_items ?? [])
      .map((i) => `${i.product_name_snapshot} (${i.variant_title_snapshot}) x ${i.quantity}`)
      .join('; ');
    lines.push(
      [
        r.order_number,
        r.created_at,
        r.paid_at ?? '',
        r.payment_status,
        r.is_prebooking || r.payment_status === 'not_required' ? 'Pre-booking' : 'Paid checkout',
        r.payment_gateway,
        r.fulfillment_status,
        r.customer_name,
        r.customer_phone,
        r.shipping_address_line1,
        r.shipping_address_line2 ?? '',
        r.shipping_city,
        r.shipping_state,
        r.shipping_pincode,
        itemsText,
        (Number(r.subtotal_paise) / 100).toFixed(2),
        (Number(r.discount_paise) / 100).toFixed(2),
        (Number(r.shipping_paise) / 100).toFixed(2),
        (Number(r.total_paise) / 100).toFixed(2),
        r.gateway_payment_id ?? '',
        r.delivery_person_name ?? '',
        r.delivery_person_phone ?? '',
        r.expected_delivery_time ?? '',
      ]
        .map(csvCell)
        .join(','),
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(lines.join('\r\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="alumist-orders-${stamp}.csv"`,
      'Cache-Control': 'private, no-store, max-age=0, must-revalidate',
    },
  });
}
