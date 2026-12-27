import Link from 'next/link';
import { formatInr, type NotificationLogRow, type OrderRow } from '@alcamist/shared';
import { AdminShell } from '@/components/AdminShell';
import {
  ResendOrderAlertButton,
  SendTestAlertButton,
} from '@/components/AdminAlertButtons';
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
  ] = await Promise.all([
    supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('payment_status', 'paid')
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
    supabase.from('store_settings').select('free_shipping_threshold_paise').eq('id', 1).maybeSingle(),
    supabase
      .from('orders')
      .select('id, order_number, customer_name, total_paise, payment_status, needs_review_reason, updated_at')
      .in('payment_status', ['paid', 'needs_review', 'refunded'])
      .order('updated_at', { ascending: false })
      .limit(10),
    supabase
      .from('notification_logs')
      .select('id, order_id, order_number, alert_type, status, error_message, provider_message_id, created_at')
      .order('created_at', { ascending: false })
      .limit(12),
    supabase
      .from('orders')
      .select('total_paise, paid_at')
      .eq('payment_status', 'paid'),
  ]);

  const paidRows = (paidRevenueRows ?? []) as Array<{ total_paise: number; paid_at: string | null }>;
  const { totalRevenuePaise, last7DaysRevenuePaise, avgOrderPaise } = getRevenueSummary(
    paidRows,
    getLast7DaysCutoffMs(),
  );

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

      {/* Action queue KPIs */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/orders?tab=active" className="rounded-2xl border border-border-warm bg-surface p-5">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-espresso/60">
            New Paid Orders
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
            {formatInr(Number(settings?.free_shipping_threshold_paise ?? 69900))}
          </p>
        </Link>
      </div>

      <section className="mt-8 rounded-2xl border border-border-warm bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-espresso/70">
              Alerts (Paid, Needs Review, Refunds &amp; Notification Logs)
            </h2>
            <p className="mt-1 text-xs text-espresso/60">
              Sent through the storefront server route — admin never holds the email API key.
            </p>
          </div>
          <SendTestAlertButton />
        </div>

        {alertOrders.length === 0 && notifLogs.length === 0 ? (
          <p className="mt-3 text-sm text-espresso/70">No alerts yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border-warm text-sm">
            {notifLogs.map((log) => (
              <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="min-w-0 flex-1">
                  <span
                    className={`mr-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      log.status === 'sent'
                        ? 'bg-emerald-100 text-emerald-900'
                        : log.status === 'skipped'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-red-100 text-red-800'
                    }`}
                  >
                    Email {log.status}
                  </span>
                  <span className="font-mono text-xs font-semibold">
                    {log.order_number ?? 'Test Alert'}
                  </span>{' '}
                  <span className="text-xs text-espresso/70">
                    ({log.alert_type})
                    {log.error_message ? ` — ${log.error_message}` : ''}
                    {log.provider_message_id ? ` · ${log.provider_message_id}` : ''}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {log.order_id &&
                    log.order_number &&
                    log.alert_type !== 'test_alert' &&
                    log.status !== 'sent' && (
                      <ResendOrderAlertButton
                        orderId={log.order_id}
                        orderNumber={log.order_number}
                        alertType={log.alert_type}
                        variant="compact"
                      />
                    )}
                  <span className="text-xs text-espresso/50">
                    {new Date(log.created_at).toLocaleString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}{' '}
                    IST
                  </span>
                </div>
              </li>
            ))}

            {alertOrders.map((order) => {
              const resendType =
                order.payment_status === 'needs_review'
                  ? 'order_needs_review'
                  : order.payment_status === 'refunded'
                    ? 'order_refunded'
                    : 'order_paid';
              return (
                <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <span
                      className={`mr-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        order.payment_status === 'needs_review'
                          ? 'bg-amber-100 text-amber-900'
                          : order.payment_status === 'refunded'
                            ? 'bg-purple-100 text-purple-900'
                            : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      {order.payment_status.replace('_', ' ')}
                    </span>
                    <Link
                      href={`/orders/${order.id}`}
                      className="font-mono text-xs font-semibold underline-offset-2 hover:underline"
                    >
                      {order.order_number}
                    </Link>{' '}
                    <span className="text-xs text-espresso/75">
                      · {order.customer_name} · {formatInr(Number(order.total_paise))}
                      {order.needs_review_reason ? ` · ${order.needs_review_reason}` : ''}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <ResendOrderAlertButton
                      orderId={order.id}
                      orderNumber={order.order_number}
                      alertType={resendType}
                      variant="compact"
                    />
                    <span className="text-xs text-espresso/50">
                      {new Date(order.updated_at).toLocaleString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}{' '}
                      IST
                    </span>
                  </div>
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
