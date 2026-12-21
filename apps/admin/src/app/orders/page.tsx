import { formatInr, FULFILLMENT_STATUS_LABELS, PAYMENT_STATUS_LABELS, type OrderRow } from '@alcamist/shared';
import {
  createShipmentAwbAction,
  recordManualDeliveryStatusAction,
  syncOrderTrackingAction,
} from '@/app/actions';
import { AdminShell } from '@/components/AdminShell';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';
import { isMockShiprocketMode } from '@/lib/shipping/shiprocket';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  const admin = await requireAdminPage();
  const supabase = createAdminServiceClient();
  const mockMode = isMockShiprocketMode();

  const { data: orders } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  const rows = (orders ?? []) as OrderRow[];

  return (
    <AdminShell adminEmail={admin.email}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-espresso">Orders &amp; Fulfillment Queue</h1>
          <p className="mt-1 text-sm text-espresso/70">
            Create AWBs, sync courier scans, and update delivery status.
          </p>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-border-warm bg-surface p-8 text-sm text-espresso/70">
          No orders in the database yet.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {rows.map((order) => (
            <article key={order.id} className="min-w-0 rounded-2xl border border-border-warm bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1 break-words">
                  <p className="font-mono text-sm font-semibold text-espresso">
                    {order.order_number}
                  </p>
                  <p className="mt-1 text-sm text-espresso/80">
                    {order.customer_name} · {order.customer_phone} · {order.shipping_city},{' '}
                    {order.shipping_state} ({order.shipping_pincode})
                  </p>
                  <p className="mt-1 text-xs text-espresso/60">
                    Total: <strong>{formatInr(Number(order.total_paise))}</strong> · Payment:{' '}
                    <strong>{PAYMENT_STATUS_LABELS[order.payment_status]}</strong> · Fulfillment:{' '}
                    <strong>{FULFILLMENT_STATUS_LABELS[order.fulfillment_status]}</strong>
                  </p>
                  {order.needs_review_reason && (
                    <p className="mt-2 rounded-lg bg-terracotta/10 px-3 py-1.5 text-xs font-medium text-terracotta">
                      Review: {order.needs_review_reason}
                    </p>
                  )}
                  {order.awb_tracking_code && (
                    <p className="mt-2 break-all text-xs text-espresso/75">
                      AWB: <span className="font-mono font-semibold">{order.awb_tracking_code}</span>{' '}
                      ({order.courier_name ?? 'Courier'})
                      {order.label_url && (
                        <>
                          {' '}
                          ·{' '}
                          <a
                            href={order.label_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[44px] items-center underline"
                          >
                            Print Label
                          </a>
                        </>
                      )}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {order.payment_status === 'paid' && !order.awb_tracking_code && (
                    <form action={createShipmentAwbAction}>
                      <input type="hidden" name="orderId" value={order.id} />
                      <button
                        type="submit"
                        className="min-h-[44px] rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-cream hover:bg-terracotta"
                      >
                        {mockMode ? 'Create Mock AWB' : 'Create Shiprocket AWB & Label'}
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
                          {mockMode ? 'Sync Mock Scans' : 'Sync AWB'}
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
              </div>
            </article>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
