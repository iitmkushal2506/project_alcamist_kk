import Link from 'next/link';
import { AdminShell } from '@/components/AdminShell';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';
import { formatInr } from '@alcamist/shared';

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
    supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
  ]);

  return (
    <AdminShell adminEmail={admin.email}>
      <h1 className="text-2xl font-semibold text-espresso">Operations Overview</h1>
      <p className="mt-1 text-sm text-espresso/70">
        Live summary from the shared Alcamist Supabase database.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/orders" className="rounded-2xl border border-border-warm bg-surface p-5">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-espresso/60">
            Ready to Ship
          </p>
          <p className="mt-2 text-3xl font-semibold text-espresso">{paidUnfulfilled ?? 0}</p>
        </Link>

        <Link href="/orders" className="rounded-2xl border border-border-warm bg-surface p-5">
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
            Free Shipping Above
          </p>
          <p className="mt-2 text-3xl font-semibold text-espresso">
            {formatInr(Number(settings?.free_shipping_threshold_paise ?? 69900))}
          </p>
        </Link>
      </div>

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
