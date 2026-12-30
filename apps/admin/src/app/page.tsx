import Link from 'next/link';
import { formatInr, type NotificationLogRow, type OrderRow } from '@alcamist/shared';
import { AdminShell } from '@/components/AdminShell';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function getRevenueSummary(
  rows: Array<{ total_paise: number; paid_at: string | null }>,
  cutoffMs: number,
) {
  const totalRevenuePaise = rows.reduce((sum, r) => sum + Number(r.total_paise), 0);
  const last7DaysRevenuePaise = rows.reduce(
    (sum, r) =>
      r.paid_at && new Date(r.paid_at).getTime() >= cutoffMs ? sum + Number(r.total_paise) : sum,
    0,
  );
  const avgOrderPaise = rows.length > 0 ? Math.round(totalRevenuePaise / rows.length) : 0;
  return { totalRevenuePaise, last7DaysRevenuePaise, avgOrderPaise };
}

function getLast7DaysCutoffMs(): number {
  return Date.now() - 7 * 24 * 60 * 60 * 1000;
}

export default async function AdminOverviewPage() {
  const admin = await requireAdminPage();
  const supabase = createAdminServiceClient();

  const [
    { count: paidUnfulfilled },
    { count: needsReview },
    { count: pendingReviews },
    { data: lowStockVariants },
    { data: settings },
    { data: recentAlertOrders },
    { data: failedNotifications },
    { data: paidRevenueRows },
    { data: prebookingRows },
  ] = await Promise.all([
    supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .in('payment_status', ['paid', 'not_required'])
      .eq('fulfillment_status', 'unfulfilled'),
    supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('payment_status', 'needs_review'),
    supabase
      .from('reviews')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending'),
    supabase
      .from('product_variants')
      .select('id, sku, title, stock_qty, low_stock_threshold')
      .lte('stock_qty', 10)
      .order('stock_qty', { ascending: true })
      .limit(10),
    supabase.from('store_settings').select('checkout_mode, free_shipping_threshold_paise').eq('id', 1).maybeSingle(),
    supabase
      .from('orders')
      .select('id, order_number, is_prebooking, customer_name, total_paise, payment_status, needs_review_reason, updated_at')
      .in('payment_status', ['paid', 'not_required', 'needs_review', 'refunded'])
      .order('updated_at', { ascending: false })
      .limit(10),
    supabase
      .from('notification_logs')
      .select('id, order_id, order_number, alert_type, status, error_message, provider_message_id, created_at')
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('orders')
      .select('total_paise, paid_at')
      .eq('payment_status', 'paid'),
    supabase
      .from('orders')
      .select('total_paise, fulfillment_status')
      .eq('payment_status', 'not_required'),
  ]);

  const paidRows = (paidRevenueRows ?? []) as Array<{ total_paise: number; paid_at: string | null }>;
  const { totalRevenuePaise, last7DaysRevenuePaise, avgOrderPaise } = getRevenueSummary(
    paidRows,
    getLast7DaysCutoffMs(),
  );
  const prebookedList = (prebookingRows ?? []) as Array<{ total_paise: number; fulfillment_status: string }>;
  const activePrebookings = prebookedList.filter((r) => r.fulfillment_status !== 'cancelled');
  const prebookedValuePaise = activePrebookings.reduce((sum, r) => sum + Number(r.total_paise), 0);

  const alertOrders = (recentAlertOrders ?? []) as Array<
    Pick<
      OrderRow,
      'id' | 'order_number' | 'customer_name' | 'total_paise' | 'payment_status' | 'needs_review_reason' | 'updated_at'
    >
  >;
  const notifLogs = (failedNotifications ?? []) as Array<
    Pick<
      NotificationLogRow,
      | 'id'
      | 'order_id'
      | 'order_number'
      | 'alert_type'
      | 'status'
      | 'error_message'
      | 'provider_message_id'
      | 'created_at'
    >
  >;

  // Map each order to its latest email alert log (notifLogs is ordered newest-first)
  const latestLogByOrderId = new Map<string, (typeof notifLogs)[number]>();
  for (const log of notifLogs) {
    if (log.order_id && !latestLogByOrderId.has(log.order_id)) {
      latestLogByOrderId.set(log.order_id, log);
    }
  }

  return (
    <AdminShell adminEmail={admin.email} initialNewOrdersCount={paidUnfulfilled ?? 0}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-espresso">Operations Overview</h1>
          <p className="mt-1 text-sm text-espresso/70">
            Live summary from the shared Alumist database.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/orders?tab=active"
            className="inline-flex min-h-[40px] items-center rounded-full bg-espresso px-4 text-xs font-semibold text-cream hover:bg-terracotta"
          >
            Active Queue
          </Link>
          <Link
            href="/products"
            className="inline-flex min-h-[40px] items-center rounded-full border border-border-warm bg-surface px-4 text-xs font-semibold text-espresso hover:border-espresso"
          >
            Update Stock
          </Link>
          <Link
            href="/pincodes"
            className="inline-flex min-h-[40px] items-center rounded-full border border-border-warm bg-surface px-4 text-xs font-semibold text-espresso hover:border-espresso"
          >
            PIN Codes
          </Link>
        </div>
      </div>

      {/* Revenue summary */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border-warm bg-espresso p-5 text-cream">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-cream/65">
            Total Paid Revenue
          </p>
          <p className="mt-2 text-3xl font-semibold">{formatInr(totalRevenuePaise)}</p>
        </div>
        <div className="rounded-2xl border border-border-warm bg-surface p-5">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-espresso/60">
            Last 7 Days
          </p>
          <p className="mt-2 text-3xl font-semibold text-espresso">
            {formatInr(last7DaysRevenuePaise)}
          </p>
        </div>
        <div className="rounded-2xl border border-border-warm bg-surface p-5">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-espresso/60">
            Paid Orders
          </p>
          <p className="mt-2 text-3xl font-semibold text-espresso">{paidRows.length}</p>
        </div>
        <div className="rounded-2xl border border-border-warm bg-surface p-5">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-espresso/60">
            Avg. Order Value
          </p>
          <p className="mt-2 text-3xl font-semibold text-espresso">{formatInr(avgOrderPaise)}</p>
        </div>
      </div>

      {/* Pre-booked value kept strictly separate from paid revenue */}
      <div className="mt-4 rounded-2xl border-2 border-amber-300 bg-amber-50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-900">
              Pre-booked value, not collected
            </p>
            <p className="mt-1 text-3xl font-semibold text-amber-950">
              {formatInr(prebookedValuePaise)}
            </p>
            <p className="mt-0.5 text-xs text-amber-900/80">
              {activePrebookings.length} non-cancelled pre-booking
              {activePrebookings.length === 1 ? '' : 's'} · Excluded from paid revenue above.
            </p>
          </div>
          <Link
            href="/orders?tab=active&type=prebooking"
            className="inline-flex min-h-[42px] items-center rounded-full bg-amber-900 px-4 text-xs font-semibold text-white hover:bg-amber-950"
          >
            View Pre-bookings
          </Link>
        </div>
      </div>

      {/* Action queue KPIs */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/orders?tab=active" className="rounded-2xl border border-border-warm bg-surface p-5">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-espresso/60">
            New Orders / Pre-bookings
          </p>
          <p className="mt-2 text-3xl font-semibold text-espresso">{paidUnfulfilled ?? 0}</p>
        </Link>

        <Link href="/orders?tab=other" className="rounded-2xl border border-border-warm bg-surface p-5">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-terracotta">
            Needs Review / Refund
          </p>
          <p className="mt-2 text-3xl font-semibold text-terracotta">{needsReview ?? 0}</p>
        </Link>

        <Link href="/reviews" className="rounded-2xl border border-border-warm bg-surface p-5">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-espresso/60">
            Pending Reviews
          </p>
          <p className="mt-2 text-3xl font-semibold text-espresso">{pendingReviews ?? 0}</p>
        </Link>

        <Link href="/settings" className="rounded-2xl border border-border-warm bg-surface p-5">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-espresso/60">
            Free Delivery Above
          </p>
          <p className="mt-2 text-3xl font-semibold text-espresso">
            {formatInr(Number(settings?.free_shipping_threshold_paise ?? 49900))}
          </p>
        </Link>
      </div>

      <section className="mt-8 rounded-2xl border border-border-warm bg-surface p-5">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-espresso/70">
            Recent Alerts
          </h2>
          <p className="mt-1 text-xs text-espresso/60">
            One row per order with payment &amp; latest email status.
          </p>
        </div>

        {alertOrders.length === 0 ? (
          <p className="mt-3 text-sm text-espresso/70">No alerts yet.</p>
        ) : (
          <ul className="mt-4 max-h-[420px] divide-y divide-border-warm overflow-y-auto pr-1 text-sm">
            {alertOrders.map((order) => {
              const latestLog = latestLogByOrderId.get(order.id);
              return (
                <li key={order.id} className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          order.payment_status === 'needs_review'
                            ? 'bg-amber-100 text-amber-900'
                            : order.payment_status === 'not_required'
                              ? 'bg-amber-200 text-amber-950'
                              : order.payment_status === 'refunded'
                                ? 'bg-purple-100 text-purple-900'
                                : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        {order.payment_status === 'not_required'
                          ? 'Pre-booking'
                          : order.payment_status.replace('_', ' ')}
                      </span>
                      {latestLog ? (
                        <span
                          title={
                            latestLog.error_message ??
                            latestLog.provider_message_id ??
                            undefined
                          }
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            latestLog.status === 'sent'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : latestLog.status === 'skipped'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-red-50 text-red-800 border border-red-200'
                          }`}
                        >
                          Email {latestLog.status}
                        </span>
                      ) : (
                        <span className="rounded-full bg-cream px-2 py-0.5 text-[10px] font-bold uppercase text-espresso/55">
                          No email log
                        </span>
                      )}
                      <Link
                        href={`/orders/${order.id}`}
                        className="font-mono text-xs font-semibold underline-offset-2 hover:underline"
                      >
                        {order.order_number}
                      </Link>
                      <span className="text-xs text-espresso/75">
                        · {order.customer_name} · {formatInr(Number(order.total_paise))}
                      </span>
                    </div>
                    {(order.needs_review_reason ||
                      (latestLog && latestLog.status !== 'sent' && latestLog.error_message)) && (
                      <p className="mt-1 text-[11px] text-espresso/65">
                        {order.needs_review_reason && <span>{order.needs_review_reason}</span>}
                        {order.needs_review_reason &&
                          latestLog &&
                          latestLog.status !== 'sent' &&
                          latestLog.error_message &&
                          ' · '}
                        {latestLog &&
                          latestLog.status !== 'sent' &&
                          latestLog.error_message && (
                            <span>Email issue: {latestLog.error_message}</span>
                          )}
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-espresso/50">
                    {new Date(order.updated_at).toLocaleString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}{' '}
                    IST
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-8 rounded-2xl border border-border-warm bg-surface p-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-espresso/70">
          Low Stock Watchlist (≤ 10 units)
        </h2>
        {!lowStockVariants || lowStockVariants.length === 0 ? (
          <p className="mt-3 text-sm text-espresso/70">All active variants are well stocked.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border-warm text-sm">
            {lowStockVariants.map((v) => (
              <li key={v.id} className="flex justify-between py-2">
                <span>
                  <span className="font-mono text-xs text-espresso/60">{v.sku}</span> · {v.title}
                </span>
                <span className="font-semibold text-terracotta">{v.stock_qty} left</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminShell>
  );
}
