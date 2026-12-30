import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  BRAND_NAME,
  formatInr,
  FULFILLMENT_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderItemRow,
  type OrderRow,
} from '@alcamist/shared';
import { PrintButton } from '@/components/PrintButton';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function PackingSlipPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const { id } = await params;

  const supabase = createAdminServiceClient();
  const { data: order } = await supabase
    .from('orders')
    .select(
      'id, order_number, is_prebooking, created_at, payment_status, fulfillment_status, customer_name, customer_phone, shipping_address_line1, shipping_address_line2, shipping_city, shipping_state, shipping_pincode, delivery_person_name, delivery_person_phone, expected_delivery_time, subtotal_paise, discount_paise, tax_paise, shipping_paise, total_paise, order_items(id, product_name_snapshot, variant_title_snapshot, sku_snapshot, quantity, line_total_paise)',
    )
    .eq('id', id)
    .maybeSingle();

  if (!order) notFound();

  type SlipItem = Pick<
    OrderItemRow,
    'id' | 'product_name_snapshot' | 'variant_title_snapshot' | 'sku_snapshot' | 'quantity' | 'line_total_paise'
  >;
  type SlipOrder = Pick<
    OrderRow,
    | 'id'
    | 'order_number'
    | 'is_prebooking'
    | 'created_at'
    | 'payment_status'
    | 'fulfillment_status'
    | 'customer_name'
    | 'customer_phone'
    | 'shipping_address_line1'
    | 'shipping_address_line2'
    | 'shipping_city'
    | 'shipping_state'
    | 'shipping_pincode'
    | 'delivery_person_name'
    | 'delivery_person_phone'
    | 'expected_delivery_time'
    | 'subtotal_paise'
    | 'discount_paise'
    | 'tax_paise'
    | 'shipping_paise'
    | 'total_paise'
  > & { order_items?: SlipItem[] };
  const row = order as unknown as SlipOrder;
  const items = row.order_items ?? [];
  const isPrebooking = Boolean(row.is_prebooking || row.payment_status === 'not_required');

  return (
    <div className="min-h-screen bg-white p-6 text-black sm:p-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between gap-3 print:hidden">
          <Link
            href="/orders"
            className="text-xs font-semibold underline underline-offset-2"
          >
            ← Back to Orders
          </Link>
          <PrintButton />
        </div>

        <article className="rounded-2xl border-2 border-black p-6 sm:p-8 print:rounded-none print:border print:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black pb-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">{BRAND_NAME}</h1>
              <p className="text-xs uppercase tracking-[0.14em] text-black/65">Packing Slip</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-sm font-bold">{row.order_number}</p>
              <p className="text-xs text-black/70">
                {new Date(row.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
              </p>
              <p className="mt-0.5 text-xs font-semibold">
                {PAYMENT_STATUS_LABELS[row.payment_status]} ·{' '}
                {FULFILLMENT_STATUS_LABELS[row.fulfillment_status]}
              </p>
            </div>
          </div>

          <section className="mt-5 grid gap-4 border-b border-black/20 pb-5 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-black/60">
                Deliver To
              </p>
              <p className="mt-1 text-sm font-bold">{row.customer_name}</p>
              <p className="text-sm">{row.shipping_address_line1}</p>
              {row.shipping_address_line2 && (
                <p className="text-sm">{row.shipping_address_line2}</p>
              )}
              <p className="text-sm">
                {row.shipping_city}, {row.shipping_state} —{' '}
                <strong className="font-mono">{row.shipping_pincode}</strong>
              </p>
              <p className="mt-1 text-sm font-semibold">Phone: {row.customer_phone}</p>
            </div>

            {(row.delivery_person_name || row.expected_delivery_time) && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-black/60">
                  Delivery Note
                </p>
                {row.delivery_person_name && (
                  <p className="mt-1 text-sm">
                    <strong>Assigned:</strong> {row.delivery_person_name}
                    {row.delivery_person_phone ? ` (${row.delivery_person_phone})` : ''}
                  </p>
                )}
                {row.expected_delivery_time && (
                  <p className="mt-0.5 text-sm">
                    <strong>Expected:</strong> {row.expected_delivery_time}
                  </p>
                )}
              </div>
            )}
          </section>

          <table className="mt-5 w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-black text-left text-xs uppercase tracking-[0.1em]">
                <th className="py-2">Item</th>
                <th className="py-2">SKU</th>
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-black/15">
                  <td className="py-2.5">
                    <p className="font-semibold">{item.product_name_snapshot}</p>
                    <p className="text-xs text-black/65">{item.variant_title_snapshot}</p>
                  </td>
                  <td className="py-2.5 font-mono text-xs">{item.sku_snapshot}</td>
                  <td className="py-2.5 text-right font-semibold">{item.quantity}</td>
                  <td className="py-2.5 text-right font-semibold">
                    {formatInr(Number(item.line_total_paise))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 ml-auto max-w-xs space-y-1 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatInr(Number(row.subtotal_paise))}</span>
            </div>
            {Number(row.discount_paise) > 0 && (
              <div className="flex justify-between">
                <span>Discount</span>
                <span>-{formatInr(Number(row.discount_paise))}</span>
              </div>
            )}
            {Number(row.tax_paise ?? 0) > 0 && (
              <div className="flex justify-between">
                <span>Tax</span>
                <span>{formatInr(Number(row.tax_paise))}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery</span>
              <span>
                {Number(row.shipping_paise) === 0
                  ? 'Free'
                  : formatInr(Number(row.shipping_paise))}
              </span>
            </div>
            <div className="flex justify-between border-t border-black pt-2 text-base font-extrabold">
              <span>{isPrebooking ? 'Estimated Total (not collected)' : 'Total Paid'}</span>
              <span>{formatInr(Number(row.total_paise))}</span>
            </div>
          </div>

          <p className="mt-8 border-t border-black/20 pt-3 text-center text-[11px] text-black/60">
            {isPrebooking
              ? 'Pre-booking — payment not taken online yet.'
              : 'Prepaid order — do not collect cash on delivery.'}
          </p>
        </article>
      </div>
    </div>
  );
}
