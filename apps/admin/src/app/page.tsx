import Link from 'next/link';
import { formatInr, type NotificationLogRow, type OrderRow } from '@alcamist/shared';
import { AdminShell } from '@/components/AdminShell';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';

export const dynamic = 'force-dynamic';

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
      .select('id, order_number, alert_type, status, error_message, created_at')
      .in('status', ['failed', 'skipped'])
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  const alertOrders = (recentAlertOrders ?? []) as Array<
    Pick<
      OrderRow,
      'id' | 'order_number' | 'customer_name' | 'total_paise' | 'payment_status' | 'needs_review_reason' | 'updated_at'
    >
  >;
  const notifFailures = (failedNotifications ?? []) as Array<
    Pick<NotificationLogRow, 'id' | 'order_number' | 'alert_type' | 'status' | 'error_message' | 'created_at'>
  >;

  return (
    <AdminShell adminEmail={admin.email}>
      <h1 className="text-2xl font-semibold text-espresso">Operations Overview</h1>
      <p className="mt-1 text-sm text-espresso/70">
        Live summary from the shared Alumist database.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-espresso/70">
          Alerts (Paid, Needs Review, Refunds &amp; Failed Notifications)
        </h2>

        {alertOrders.length === 0 && notifFailures.length === 0 ? (
          <p className="mt-3 text-sm text-espresso/70">No alerts yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border-warm text-sm">
            {notifFailures.map((log) => (
              <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="mr-2 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase text-red-800">
                    Email {log.status}
                  </span>
                  <span className="font-mono text-xs font-semibold">
                    {log.order_number ?? 'Order'}
                  </span>{' '}
                  <span className="text-xs text-espresso/70">
                    ({log.alert_type}) — {log.error_message ?? 'Check email config'}
                  </span>
                </div>
                <span className="text-xs text-espresso/50">
                  {new Date(log.created_at).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </span>
              </li>
            ))}

            {alertOrders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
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
                    href={`/orders?tab=${order.payment_status === 'paid' ? 'active' : 'other'}&order=${encodeURIComponent(order.order_number)}`}
                    className="font-mono text-xs font-semibold underline-offset-2 hover:underline"
                  >
                    {order.order_number}
                  </Link>{' '}
                  <span className="text-xs text-espresso/75">
                    · {order.customer_name} · {formatInr(Number(order.total_paise))}
                    {order.needs_review_reason ? ` · ${order.needs_review_reason}` : ''}
                  </span>
                </div>
                <span className="text-xs text-espresso/50">
                  {new Date(order.updated_at).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </span>
              </li>
            ))}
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
