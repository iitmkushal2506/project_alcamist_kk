import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  buildWhatsAppOrderUpdateUrl,
  canAdvanceFulfillmentStatus,
  formatInr,
  FULFILLMENT_STATUS_LABELS,
  MANUAL_FULFILLMENT_STATUSES,
  MANUAL_STATUS_BUTTON_LABELS,
  PAYMENT_STATUS_LABELS,
  type NotificationLogRow,
  type OrderEventRow,
  type OrderItemRow,
  type OrderRow,
} from '@alcamist/shared';
import {
  updateDeliveryDetailsAction,
  updateManualOrderStatusAction,
} from '@/app/actions';
import { ResendOrderAlertButton } from '@/components/AdminAlertButtons';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmActionForm } from '@/components/ConfirmActionForm';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';
import { isManualShippingMode } from '@/lib/shipping/shiprocket';

export const dynamic = 'force-dynamic';

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireAdminPage();
  const { id } = await params;
  const manualMode = isManualShippingMode();

  const storefrontUrl = (
    process.env.STOREFRONT_PUBLIC_URL ??
    process.env.NEXT_PUBLIC_STOREFRONT_URL ??
    'http://localhost:3000'
  ).replace(/\/$/, '');

  const supabase = createAdminServiceClient();
  const [{ data: order }, { data: orderAlertLogs }] = await Promise.all([
    supabase
      .from('orders')
      .select(
        'id, order_number, created_at, paid_at, shipped_at, delivered_at, payment_gateway, payment_status, fulfillment_status, gateway_order_id, gateway_payment_id, needs_review_reason, applied_promotion_code, customer_name, customer_phone, shipping_address_line1, shipping_address_line2, shipping_city, shipping_state, shipping_pincode, delivery_person_name, delivery_person_phone, expected_delivery_time, awb_tracking_code, courier_name, subtotal_paise, discount_paise, shipping_paise, total_paise, order_items(id, product_name_snapshot, variant_title_snapshot, sku_snapshot, quantity, mrp_at_purchase_paise, price_at_purchase_paise, line_total_paise), order_events(id, event_type, source, status_from, status_to, message, courier_checkpoint, courier_location, occurred_at)',
      )
      .eq('id', id)
      .order('occurred_at', { referencedTable: 'order_events', ascending: false })
      .maybeSingle(),
    supabase
      .from('notification_logs')
      .select('id, alert_type, status, error_message, provider_message_id, created_at')
      .eq('order_id', id)
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  if (!order) notFound();
  const alertLogs = (orderAlertLogs ?? []) as Array<
    Pick<
      NotificationLogRow,
      'id' | 'alert_type' | 'status' | 'error_message' | 'provider_message_id' | 'created_at'
    >
  >;

  type DetailItem = Pick<
    OrderItemRow,
    | 'id'
    | 'product_name_snapshot'
    | 'variant_title_snapshot'
    | 'sku_snapshot'
    | 'quantity'
    | 'mrp_at_purchase_paise'
    | 'price_at_purchase_paise'
    | 'line_total_paise'
  >;
  type DetailEvent = Pick<
    OrderEventRow,
    | 'id'
    | 'event_type'
    | 'source'
    | 'status_from'
    | 'status_to'
    | 'message'
    | 'courier_checkpoint'
    | 'courier_location'
    | 'occurred_at'
  >;
  type DetailOrder = Pick<
    OrderRow,
    | 'id'
    | 'order_number'
    | 'created_at'
    | 'paid_at'
    | 'shipped_at'
    | 'delivered_at'
    | 'payment_gateway'
    | 'payment_status'
    | 'fulfillment_status'
    | 'gateway_order_id'
    | 'gateway_payment_id'
    | 'needs_review_reason'
    | 'applied_promotion_code'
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
    | 'awb_tracking_code'
    | 'courier_name'
    | 'subtotal_paise'
    | 'discount_paise'
    | 'shipping_paise'
    | 'total_paise'
  > & {
    order_items?: DetailItem[];
    order_events?: DetailEvent[];
  };

  const row = order as unknown as DetailOrder;
  const items = row.order_items ?? [];
  const events = row.order_events ?? [];

  const trackingUrl = `${storefrontUrl}/track-order?order=${encodeURIComponent(row.order_number)}`;
  const whatsappUrl = buildWhatsAppOrderUpdateUrl({
    phone: row.customer_phone,
    orderNumber: row.order_number,
    status: row.fulfillment_status,
    trackingUrl,
  });

  return (
    <AdminShell adminEmail={admin.email}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/orders" className="text-xs font-semibold text-espresso/70 underline underline-offset-2 hover:text-espresso">
            ← Back to Orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-2xl font-semibold text-espresso">{row.order_number}</h1>
            <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs font-semibold text-espresso">
              {PAYMENT_STATUS_LABELS[row.payment_status]}
            </span>
            <span className="rounded-full bg-espresso/10 px-2.5 py-0.5 text-xs font-semibold text-espresso">
              {FULFILLMENT_STATUS_LABELS[row.fulfillment_status]}
            </span>
          </div>
          <p className="mt-1 text-xs text-espresso/65">
            Placed{' '}
            {new Date(row.created_at).toLocaleString('en-IN', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
            {row.paid_at && (
              <>
                {' '}
                · Paid{' '}
                {new Date(row.paid_at).toLocaleString('en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-start gap-2">
          {(row.payment_status === 'paid' ||
            row.payment_status === 'needs_review' ||
            row.payment_status === 'refunded' ||
            row.payment_status === 'refund_pending') && (
            <ResendOrderAlertButton
              orderId={row.id}
              orderNumber={row.order_number}
              alertType={
                row.payment_status === 'needs_review'
                  ? 'order_needs_review'
                  : row.payment_status === 'refunded' || row.payment_status === 'refund_pending'
                    ? 'order_refunded'
                    : 'order_paid'
              }
            />
          )}
          <Link
            href={`/orders/${row.id}/packing-slip`}
            className="inline-flex min-h-[42px] items-center rounded-full border border-border-warm bg-surface px-4 text-xs font-semibold text-espresso hover:border-espresso"
          >
            Packing Slip
          </Link>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center rounded-full bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            Send update on WhatsApp
          </a>
        </div>
      </div>

      {row.needs_review_reason && (
        <div className="mt-5 rounded-2xl border border-terracotta/40 bg-terracotta/10 px-4 py-3 text-sm font-medium text-terracotta">
          Needs review: {row.needs_review_reason}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Delivery address */}
          <section className="rounded-2xl border border-border-warm bg-surface p-5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-espresso/65">
              Shipping Address
            </h2>
            <p className="mt-2 text-base font-semibold text-espresso">{row.customer_name}</p>
            <p className="mt-1 text-sm text-espresso/85">{row.shipping_address_line1}</p>
            {row.shipping_address_line2 && (
              <p className="text-sm text-espresso/85">{row.shipping_address_line2}</p>
            )}
            <p className="text-sm text-espresso/85">
              {row.shipping_city}, {row.shipping_state} —{' '}
              <span className="font-mono font-semibold">{row.shipping_pincode}</span>
            </p>
            <p className="mt-2 text-sm font-medium text-espresso">
              Phone:{' '}
              <a href={`tel:${row.customer_phone}`} className="underline underline-offset-2">
                {row.customer_phone}
              </a>
            </p>
          </section>

          {/* Line items */}
          <section className="rounded-2xl border border-border-warm bg-surface p-5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-espresso/65">
              Order Items ({items.reduce((sum, i) => sum + i.quantity, 0)})
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border-warm text-xs uppercase text-espresso/60">
                    <th className="py-2 pr-3">Item</th>
                    <th className="py-2 pr-3 text-right">Qty</th>
                    <th className="py-2 pr-3 text-right">Unit</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-warm">
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-3">
                        <p className="font-semibold text-espresso">{item.product_name_snapshot}</p>
                        <p className="text-xs text-espresso/65">
                          {item.variant_title_snapshot} ·{' '}
                          <span className="font-mono">{item.sku_snapshot}</span>
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 text-right font-medium">{item.quantity}</td>
                      <td className="py-2.5 pr-3 text-right text-espresso/75">
                        {formatInr(Number(item.price_at_purchase_paise))}
                      </td>
                      <td className="py-2.5 text-right font-semibold text-espresso">
                        {formatInr(Number(item.line_total_paise))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 ml-auto max-w-xs space-y-1.5 border-t border-border-warm pt-3 text-sm">
              <div className="flex justify-between text-espresso/75">
                <span>Subtotal</span>
                <span>{formatInr(Number(row.subtotal_paise))}</span>
              </div>
              {Number(row.discount_paise) > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <span>Discount {row.applied_promotion_code ? `(${row.applied_promotion_code})` : ''}</span>
                  <span>-{formatInr(Number(row.discount_paise))}</span>
                </div>
              )}
              <div className="flex justify-between text-espresso/75">
                <span>Delivery</span>
                <span>
                  {Number(row.shipping_paise) === 0
                    ? 'Free'
                    : formatInr(Number(row.shipping_paise))}
                </span>
              </div>
              <div className="flex justify-between border-t border-border-warm pt-2 text-base font-semibold text-espresso">
                <span>Total</span>
                <span>{formatInr(Number(row.total_paise))}</span>
              </div>
            </div>
          </section>

          {/* Status & delivery controls */}
          {manualMode && row.payment_status === 'paid' && (
            <section className="space-y-4 rounded-2xl border border-border-warm bg-surface p-5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-espresso/65">
                Update Delivery Status
              </h2>
              <ConfirmActionForm
                action={updateManualOrderStatusAction}
                confirmTitle={`Update Order ${row.order_number}`}
                confirmDescription="Please confirm the new delivery status and optional note before saving."
                confirmButtonLabel="Confirm & Update Status"
                className="space-y-3"
              >
                <input type="hidden" name="orderId" value={row.id} />
                <input
                  type="text"
                  name="note"
                  maxLength={180}
                  placeholder="Optional note for this update"
                  className="min-h-[42px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-sm"
                />
                <div className="flex flex-wrap gap-2">
                  {MANUAL_FULFILLMENT_STATUSES.map((nextStatus) => {
                    const allowed = canAdvanceFulfillmentStatus(row.fulfillment_status, nextStatus);
                    const isCurrent = row.fulfillment_status === nextStatus;
                    return (
                      <button
                        key={nextStatus}
                        type="submit"
                        name="status"
                        value={nextStatus}
                        disabled={!allowed}
                        className={`min-h-[40px] rounded-full px-3.5 text-xs font-semibold transition-colors ${
                          isCurrent
                            ? 'bg-espresso text-cream'
                            : allowed
                              ? 'border border-border-warm bg-cream text-espresso hover:border-espresso hover:bg-espresso hover:text-cream'
                              : 'cursor-not-allowed border border-border-warm/60 bg-cream/40 text-espresso/35'
                        }`}
                      >
                        {MANUAL_STATUS_BUTTON_LABELS[nextStatus]}
                      </button>
                    );
                  })}
                </div>
              </ConfirmActionForm>

              <ConfirmActionForm
                action={updateDeliveryDetailsAction}
                confirmTitle={`Save Delivery Info (${row.order_number})`}
                confirmDescription="These details will be shown to the customer on the Track Order page."
                confirmButtonLabel="Confirm & Save Changes"
                className="grid gap-3 border-t border-border-warm pt-4 sm:grid-cols-3"
              >
                <input type="hidden" name="orderId" value={row.id} />
                <label className="text-xs">
                  <span className="font-medium text-espresso/75">Delivery person</span>
                  <input
                    type="text"
                    name="deliveryPersonName"
                    defaultValue={row.delivery_person_name ?? ''}
                    placeholder="Optional name"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
                  />
                </label>
                <label className="text-xs">
                  <span className="font-medium text-espresso/75">Delivery phone</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    name="deliveryPersonPhone"
                    defaultValue={row.delivery_person_phone ?? ''}
                    placeholder="Optional 10-digit"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
                  />
                </label>
                <label className="text-xs">
                  <span className="font-medium text-espresso/75">Expected time</span>
                  <input
                    type="text"
                    name="expectedDeliveryTime"
                    defaultValue={row.expected_delivery_time ?? ''}
                    placeholder="e.g. Today 5–7 PM"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
                  />
                </label>
                <button
                  type="submit"
                  className="min-h-[42px] rounded-full bg-espresso px-5 text-xs font-semibold text-cream hover:bg-terracotta sm:col-span-3 sm:w-fit"
                >
                  Save Changes
                </button>
              </ConfirmActionForm>
            </section>
          )}
        </div>

        <div className="space-y-6 lg:col-span-5">
          {/* Payment reference */}
          <section className="rounded-2xl border border-border-warm bg-surface p-5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-espresso/65">
              Payment Reference
            </h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-espresso/65">Gateway</dt>
                <dd className="font-semibold uppercase text-espresso">{row.payment_gateway}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-espresso/65">Gateway Order ID</dt>
                <dd className="break-all font-mono text-espresso">{row.gateway_order_id ?? '—'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-espresso/65">Gateway Payment ID</dt>
                <dd className="break-all font-mono text-espresso">{row.gateway_payment_id ?? '—'}</dd>
              </div>
              {!manualMode && row.awb_tracking_code && (
                <div className="flex justify-between gap-2">
                  <dt className="text-espresso/65">AWB</dt>
                  <dd className="font-mono text-espresso">
                    {row.awb_tracking_code} ({row.courier_name ?? 'Courier'})
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {/* Audit timeline */}
          <section className="rounded-2xl border border-border-warm bg-surface p-5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-espresso/65">
              Merchant Email Alert Logs ({alertLogs.length})
            </h2>
            {alertLogs.length === 0 ? (
              <p className="mt-3 text-xs text-espresso/65">No email alerts logged for this order yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-border-warm text-xs">
                {alertLogs.map((log) => (
                  <li key={log.id} className="py-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          log.status === 'sent'
                            ? 'bg-emerald-100 text-emerald-900'
                            : log.status === 'skipped'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {log.status}
                      </span>
                      <span className="text-espresso/55">
                        {new Date(log.created_at).toLocaleString('en-IN', {
                          timeZone: 'Asia/Kolkata',
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}{' '}
                        IST
                      </span>
                    </div>
                    <p className="mt-1 text-espresso/75">
                      {log.alert_type}
                      {log.error_message ? ` — ${log.error_message}` : ''}
                      {log.provider_message_id ? ` · ${log.provider_message_id}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-border-warm bg-surface p-5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-espresso/65">
              Activity Timeline ({events.length})
            </h2>
            {events.length === 0 ? (
              <p className="mt-3 text-xs text-espresso/65">No events recorded yet.</p>
            ) : (
              <ol className="mt-3 space-y-3 border-l border-border-warm pl-4 text-xs">
                {events.map((ev) => (
                  <li key={ev.id} className="relative">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-espresso" />
                    <p className="font-semibold text-espresso">
                      {ev.message || ev.event_type.replaceAll('_', ' ')}
                    </p>
                    <p className="mt-0.5 text-espresso/60">
                      {new Date(ev.occurred_at).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}{' '}
                      · {ev.source}
                      {ev.status_to ? ` → ${ev.status_to}` : ''}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
