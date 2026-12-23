import { type ProductRow, type ProductVariantRow } from '@alcamist/shared';
import {
  toggleProductActiveAction,
  updateVariantInventoryAction,
  uploadProductImageAction,
} from '@/app/actions';
import { AdminShell } from '@/components/AdminShell';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  const admin = await requireAdminPage();
  const supabase = createAdminServiceClient();

  const [{ data: products }, { data: variants }] = await Promise.all([
    supabase.from('products').select('*').order('sort_order', { ascending: true }),
    supabase.from('product_variants').select('*').order('sort_order', { ascending: true }),
  ]);

  const productRows = (products ?? []) as ProductRow[];
  const variantRows = (variants ?? []) as ProductVariantRow[];

  return (
    <AdminShell adminEmail={admin.email}>
      <h1 className="text-2xl font-semibold text-espresso">Products, Variants &amp; Inventory</h1>
      <p className="mt-1 text-sm text-espresso/70">
        Update stock quantities, INR prices, active status, product photography, and inspect
        product highlight tags and verification status.
      </p>

      <div className="mt-6 space-y-6">
        {productRows.map((product) => {
          const pVariants = variantRows.filter((v) => v.product_id === product.id);
          return (
            <section key={product.id} className="rounded-2xl border border-border-warm bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-warm pb-4">
                <div>
                  <h2 className="text-lg font-semibold text-espresso">{product.name}</h2>
                  <p className="text-xs text-espresso/60">
                    /{product.slug} · {product.category} · {product.is_active ? 'Active' : 'Hidden'}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {product.benefit_pills.map((pill) => (
                      <span
                        key={pill.label}
                        className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-medium text-espresso"
                      >
                        {pill.label} ({pill.status})
                      </span>
                    ))}
                  </div>
                </div>
                <form action={toggleProductActiveAction}>
                  <input type="hidden" name="productId" value={product.id} />
                  <input type="hidden" name="nextActive" value={String(!product.is_active)} />
                  <button
                    type="submit"
                    className="min-h-[44px] rounded-full border border-border-warm px-4 py-2 text-xs font-medium text-espresso hover:border-espresso"
                  >
                    {product.is_active ? 'Hide Product' : 'Activate'}
                  </button>
                </form>
              </div>

              <div className="mt-4 space-y-3">
                {pVariants.map((variant) => (
                  <form
                    key={variant.id}
                    action={updateVariantInventoryAction}
                    className="grid gap-3 rounded-xl border border-border-warm bg-cream/60 p-3 sm:grid-cols-12 sm:items-end"
                  >
                    <input type="hidden" name="variantId" value={variant.id} />
                    <div className="min-w-0 sm:col-span-4">
                      <p className="truncate text-sm font-medium text-espresso">{variant.title}</p>
                      <p className="truncate font-mono text-[11px] text-espresso/60">{variant.sku}</p>
                    </div>
                    <label className="text-xs sm:col-span-2">
                      <span className="text-espresso/70">Stock</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        name="stockQty"
                        min={0}
                        defaultValue={variant.stock_qty}
                        className="mt-1 min-h-[44px] w-full rounded-lg border border-border-warm bg-white px-2.5 py-2 text-base"
                      />
                    </label>
                    <label className="text-xs sm:col-span-2">
                      <span className="text-espresso/70">Price (₹)</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        name="priceRupees"
                        min={1}
                        step="1"
                        defaultValue={Math.round(Number(variant.price_paise) / 100)}
                        className="mt-1 min-h-[44px] w-full rounded-lg border border-border-warm bg-white px-2.5 py-2 text-base"
                      />
                    </label>
                    <label className="text-xs sm:col-span-2">
                      <span className="text-espresso/70">MRP (₹)</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        name="mrpRupees"
                        min={1}
                        step="1"
                        defaultValue={Math.round(Number(variant.mrp_paise) / 100)}
                        className="mt-1 min-h-[44px] w-full rounded-lg border border-border-warm bg-white px-2.5 py-2 text-base"
                      />
                    </label>
                    <button
                      type="submit"
                      className="min-h-[44px] rounded-lg bg-espresso px-3 py-2 text-xs font-semibold text-cream hover:bg-terracotta sm:col-span-2"
                    >
                      Save
                    </button>
                  </form>
                ))}
              </div>

              <form
                action={uploadProductImageAction}
                className="mt-4 flex flex-col gap-3 border-t border-border-warm pt-4 text-xs sm:flex-row sm:flex-wrap sm:items-center"
              >
                <input type="hidden" name="productId" value={product.id} />
                <input
                  type="file"
                  name="image"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  required
                  className="w-full max-w-full text-xs sm:w-auto"
                />
                <input
                  type="text"
                  name="altText"
                  placeholder="Alt text"
                  className="min-h-[44px] w-full rounded-lg border border-border-warm px-3 py-2 text-base sm:w-auto"
                />
                <button
                  type="submit"
                  className="min-h-[44px] rounded-full border border-border-warm bg-cream px-4 py-2 font-medium hover:border-espresso"
                >
                  Upload to product-images
                </button>
              </form>
            </section>
          );
        })}
      </div>
    </AdminShell>
  );
}
