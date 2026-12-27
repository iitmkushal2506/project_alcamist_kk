import Link from 'next/link';
import {
  buildWhatsAppOrderUpdateUrl,
  canAdvanceFulfillmentStatus,
  formatInr,
  FULFILLMENT_STATUS_LABELS,
  MANUAL_FULFILLMENT_STATUSES,
  MANUAL_STATUS_BUTTON_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderItemRow,
  type OrderRow,
} from '@alcamist/shared';
import {
  createShipmentAwbAction,
  recordManualDeliveryStatusAction,
  syncOrderTrackingAction,
  updateDeliveryDetailsAction,
  updateManualOrderStatusAction,
} from '@/app/actions';
import { AdminShell } from '@/components/AdminShell';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';
import { isManualShippingMode, isMockShiprocketMode } from '@/lib/shipping/shiprocket';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; order?: string }>;
}) {
  const admin = await requireAdminPage();
  const { tab, order: highlightOrder } = await searchParams;
  const activeTab = tab === 'other' ? 'other' : 'active';
  const manualMode = isManualShippingMode();
  const mockMode = !manualMode && isMockShiprocketMode();

  const storefrontUrl = (
    process.env.STOREFRONT_PUBLIC_URL ??
    process.env.NEXT_PUBLIC_STOREFRONT_URL ??
    'http://localhost:3000'
  ).replace(/\/$/, '');

  const supabase = createAdminServiceClient();
  const { data: orders } = await supabase
    .from('orders')
    .select(
      'id, order_number, payment_status, fulfillment_status, customer_name, customer_phone, shipping_city, shipping_state, shipping_pincode, total_paise, needs_review_reason, awb_tracking_code, courier_name, label_url, delivery_person_name, delivery_person_phone, expected_delivery_time, created_at, order_items(id, product_name_snapshot, variant_title_snapshot, quantity)',
    )
    .order('created_at', { ascending: false })
    .limit(150);

  type OrderListItem = Pick<
    OrderItemRow,
    'id' | 'product_name_snapshot' | 'variant_title_snapshot' | 'quantity'
  >;
  type OrderWithItems = Pick<
    OrderRow,
    | 'id'
    | 'order_number'
    | 'payment_status'
    | 'fulfillment_status'
    | 'customer_name'
    | 'customer_phone'
    | 'shipping_city'
    | 'shipping_state'
    | 'shipping_pincode'
    | 'total_paise'
    | 'needs_review_reason'
    | 'awb_tracking_code'
    | 'courier_name'
    | 'label_url'
    | 'delivery_person_name'
    | 'delivery_person_phone'
    | 'expected_delivery_time'
    | 'created_at'
  > & { order_items?: OrderListItem[] };
  const allRows = (orders ?? []) as unknown as OrderWithItems[];

  const activeRows = allRows.filter((o) => o.payment_status === 'paid');
  const otherRows = allRows.filter((o) => o.payment_status !== 'paid');
  const displayedRows = activeTab === 'active' ? activeRows : otherRows;

  return (
    <AdminShell adminEmail={admin.email}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-espresso">Orders</h1>
          <p className="mt-1 text-sm text-espresso/70">
            {manualMode
              ? 'Manage paid orders with one-click delivery status updates, packing slips, and WhatsApp updates.'
              : 'Manage paid orders, AWBs, courier scans, and delivery status.'}
          </p>
        </div>

        <div className="inline-flex rounded-full border border-border-warm bg-surface p-1 text-xs font-semibold">
          <Link
            href="/orders?tab=active"
            className={`min-h-[38px] inline-flex items-center rounded-full px-4 transition-colors ${
              activeTab === 'active'
                ? 'bg-espresso text-cream'
                : 'text-espresso/70 hover:text-espresso'
            }`}
          >
            Active Queue ({activeRows.length})
          </Link>
          <Link
            href="/orders?tab=other"
            className={`min-h-[38px] inline-flex items-center rounded-full px-4 transition-colors ${
              activeTab === 'other'
                ? 'bg-espresso text-cream'
                : 'text-espresso/70 hover:text-espresso'
            }`}
          >
            Pending &amp; Failed ({otherRows.length})
          </Link>
        </div>
      </div>

      {displayedRows.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-border-warm bg-surface p-8 text-sm text-espresso/70">
          {activeTab === 'active'
            ? 'No paid orders in the active queue yet.'
            : 'No pending, failed, review, or refunded orders.'}
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {displayedRows.map((order) => {
            const isHighlighted =
              highlightOrder && order.order_number === highlightOrder.toUpperCase();
            const trackingUrl = `${storefrontUrl}/track-order?order=${encodeURIComponent(order.order_number)}`;
            const whatsappUrl = buildWhatsAppOrderUpdateUrl({
              phone: order.customer_phone,
              orderNumber: order.order_number,
              status: order.fulfillment_status,
              trackingUrl,
            });
            const items = order.order_items ?? [];

            return (
              <article
                key={order.id}
                className={`min-w-0 rounded-2xl border bg-surface p-4 sm:p-5 ${
                  isHighlighted ? 'border-2 border-espresso shadow-sm' : 'border-border-warm'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 break-words">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-sm font-semibold text-espresso">
                        {order.order_number}
                      </p>
                      <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-semibold text-espresso">
                        {PAYMENT_STATUS_LABELS[order.payment_status]}
                      </span>
                      <span className="rounded-full bg-espresso/10 px-2.5 py-0.5 text-[11px] font-semibold text-espresso">
                        {FULFILLMENT_STATUS_LABELS[order.fulfillment_status]}
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm text-espresso/85">
                      <strong>{order.customer_name}</strong> · {order.customer_phone} ·{' '}
                      {order.shipping_city}, {order.shipping_state} ({order.shipping_pincode})
                    </p>

                    <p className="mt-1 text-xs text-espresso/70">
                      {items.length > 0
                        ? items
                            .map((i) => `${i.product_name_snapshot} (${i.variant_title_snapshot}) × ${i.quantity}`)
                            .join(', ')
                        : 'Items saved with order'}{' '}
                      · Total: <strong>{formatInr(Number(order.total_paise))}</strong>
                    </p>

                    {order.needs_review_reason && (
                      <p className="mt-2 rounded-lg bg-terracotta/10 px-3 py-1.5 text-xs font-medium text-terracotta">
                        Review: {order.needs_review_reason}
                      </p>
                    )}

                    {!manualMode && order.awb_tracking_code && (
                      <p className="mt-2 break-all text-xs text-espresso/75">
                        AWB:{' '}
                        <span className="font-mono font-semibold">{order.awb_tracking_code}</span> (
                        {order.courier_name ?? 'Courier'})
                        {order.label_url && (
                          <>
                            {' '}
                            ·{' '}
                            <a
                              href={order.label_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-[36px] items-center underline"
                            >
                              Print Label
                            </a>
                          </>
                        )}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/orders/${order.id}/packing-slip`}
                      className="inline-flex min-h-[40px] items-center rounded-full border border-border-warm bg-cream px-3.5 py-2 text-xs font-semibold text-espresso hover:border-espresso"
                    >
                      Packing Slip
                    </Link>

                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center rounded-full bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      Send update on WhatsApp
                    </a>
                  </div>
                </div>

                {manualMode && order.payment_status === 'paid' && (
                  <div className="mt-4 space-y-4 border-t border-border-warm pt-4">
                    <form action={updateManualOrderStatusAction} className="space-y-3">
                      <input type="hidden" name="orderId" value={order.id} />
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          name="note"
                          maxLength={180}
                          placeholder="Optional note for this update"
                          className="min-h-[40px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:max-w-xs sm:text-xs"
                        />
                        {MANUAL_FULFILLMENT_STATUSES.map((nextStatus) => {
                          const allowed = canAdvanceFulfillmentStatus(
                            order.fulfillment_status,
                            nextStatus,
                          );
                          const isCurrent = order.fulfillment_status === nextStatus;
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
                    </form>

                    <form
                      action={updateDeliveryDetailsAction}
                      className="grid gap-2 sm:grid-cols-4 sm:items-end"
                    >
                      <input type="hidden" name="orderId" value={order.id} />
                      <label className="text-xs">
                        <span className="font-medium text-espresso/75">Delivery person</span>
                        <input
                          type="text"
                          name="deliveryPersonName"
                          defaultValue={order.delivery_person_name ?? ''}
                          placeholder="Optional name"
                          className="mt-1 min-h-[40px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
                        />
                      </label>
                      <label className="text-xs">
                        <span className="font-medium text-espresso/75">Delivery phone</span>
                        <input
                          type="tel"
                          inputMode="numeric"
                          name="deliveryPersonPhone"
                          defaultValue={order.delivery_person_phone ?? ''}
                          placeholder="Optional 10-digit"
                          className="mt-1 min-h-[40px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
                        />
                      </label>
                      <label className="text-xs">
                        <span className="font-medium text-espresso/75">Expected time</span>
                        <input
                          type="text"
                          name="expectedDeliveryTime"
                          defaultValue={order.expected_delivery_time ?? ''}
                          placeholder="e.g. Today 5–7 PM"
                          className="mt-1 min-h-[40px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
                        />
                      </label>
                      <button
                        type="submit"
                        className="min-h-[40px] rounded-full bg-espresso px-4 text-xs font-semibold text-cream hover:bg-terracotta"
                      >
                        Save Delivery Info
                      </button>
                    </form>
                  </div>
                )}

                {!manualMode && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-border-warm pt-4">
                    {order.payment_status === 'paid' && !order.awb_tracking_code && (
                      <form action={createShipmentAwbAction}>
                        <input type="hidden" name="orderId" value={order.id} />
                        <button
                          type="submit"
                          className="min-h-[44px] rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-cream hover:bg-terracotta"
                        >
                          {mockMode ? 'Create Sandbox AWB' : 'Create Shiprocket AWB & Label'}
                        </button>
                      </form>
                    )}

                    {order.awb_tracking_code && (
                      <>
                        <form action={syncOrderTrackingAction}>
                          <input type="hidden" name="awbCode" value={order.awb_tracking_code} />
                          <button
                            type="submit"
                            className="min-h-[44px] rounded-full border border-border-warm bg-cream px-4 py-2 text-xs font-medium text-espresso hover:border-espresso"
                          >
                            Sync AWB
                          </button>
                        </form>

                        {order.fulfillment_status !== 'delivered' && (
                          <form action={recordManualDeliveryStatusAction}>
                            <input type="hidden" name="awbCode" value={order.awb_tracking_code} />
                            <input type="hidden" name="status" value="delivered" />
                            <button
                              type="submit"
                              className="min-h-[44px] rounded-full border border-emerald-700/30 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
                            >
                              Mark Delivered
                            </button>
                          </form>
                        )}
                      </>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}
