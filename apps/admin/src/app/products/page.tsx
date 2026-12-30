import Image from 'next/image';
import {
  type ProductImageRow,
  type ProductRow,
  type ProductVariantRow,
} from '@alcamist/shared';
import {
  createProductAction,
  createVariantAction,
  deleteProductAction,
  deleteProductImageAction,
  deleteVariantAction,
  resetVariantImageAction,
  setActiveProductImageAction,
  toggleProductActiveAction,
  toggleVariantActiveAction,
  updateProductDetailsAction,
  updateVariantInventoryAction,
  uploadProductImageAction,
} from '@/app/actions';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmActionForm } from '@/components/ConfirmActionForm';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';

function getStoragePublicUrl(supabaseUrl: string, storagePath: string | null | undefined): string | null {
  if (!storagePath) return null;
  if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) return storagePath;
  if (!supabaseUrl) return null;
  return `${supabaseUrl}/storage/v1/object/public/product-images/${storagePath.replace(/^\/+/, '')}`;
}

function getDefaultAdminPhoto(category: string, variantTitle = ''): string {
  const key = variantTitle.trim().toLowerCase();
  if (category === 'roll-on') {
    if (key.includes('aloe')) return '/images/products/roll-on-aloe.webp';
    if (key.includes('turmeric')) return '/images/products/roll-on-turmeric.webp';
    if (key.includes('rose')) return '/images/products/roll-on-rose.webp';
    if (key.includes('charcoal')) return '/images/products/roll-on-charcoal.webp';
    if (key.includes('lavender')) return '/images/products/roll-on-lavender.webp';
    if (key.includes('mint')) return '/images/products/roll-on-cool-mint.webp';
    if (key.includes('manjisth') || key.includes('manjith')) return '/images/products/roll-on-manjistha.webp';
    if (key.includes('musk')) return '/images/products/roll-on-musk.webp';
    if (key.includes('coffee')) return '/images/products/roll-on-coffee.webp';
    if (key.includes('sandal') || key.includes('sandle')) return '/images/products/roll-on-sandalwood.webp';
    if (key.includes('palash') || key.includes('plash')) return '/images/products/roll-on-palash.webp';
    return '/images/products/roll-on-crystal.webp';
  }
  if (category === 'body-bar') {
    const isAloe = key.includes('aloe');
    const isSingle = key.includes('single');
    if (isAloe) {
      return isSingle
        ? '/images/products/body-deo-bar-aloe.webp'
        : '/images/products/body-deo-bar-aloe-pack-3.webp';
    }
    if (isSingle) return '/images/products/body-deo-bar.webp';
    return '/images/products/body-deo-bar-pack-3.webp';
  }
  if (category === 'spray-deo') {
    if (key.includes('single')) return '/images/products/spray-deo.webp';
    return '/images/products/spray-deo-pack-2.webp';
  }
  return '/images/products/roll-on-crystal.webp';
}

function getAdminProductFrameBg(src: string): string {
  switch (src) {
    case '/images/products/roll-on-aloe.webp':
      return '#F7E2C3';
    case '/images/products/roll-on-crystal.webp':
      return '#FCE4C5';
    case '/images/products/roll-on-charcoal.webp':
      return '#F6DFC1';
    case '/images/products/roll-on-rose.webp':
      return '#FCE6CA';
    case '/images/products/roll-on-turmeric.webp':
      return '#FBE0BE';
    case '/images/products/roll-on-lavender.webp':
      return '#E7DBCD';
    case '/images/products/roll-on-cool-mint.webp':
      return '#E2D8C7';
    case '/images/products/roll-on-manjistha.webp':
      return '#EBDACA';
    case '/images/products/roll-on-musk.webp':
      return '#EAD9C6';
    case '/images/products/roll-on-coffee.webp':
      return '#E6D6C5';
    case '/images/products/roll-on-sandalwood.webp':
      return '#ECE0CE';
    case '/images/products/roll-on-palash.webp':
      return '#E6DACB';
    case '/images/products/body-deo-bar-pack-3.webp':
      return '#696441';
    case '/images/products/body-deo-bar-aloe.webp':
      return '#4D5A3E';
    case '/images/products/body-deo-bar-aloe-pack-3.webp':
      return '#5A653F';
    case '/images/products/spray-deo-pack-2.webp':
      return '#6C683C';
    default:
      return '#FFFFFF';
  }
}

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  const admin = await requireAdminPage();
  const supabase = createAdminServiceClient();

  const [{ data: products }, { data: variants }, { data: uploadedImages }] = await Promise.all([
    supabase.from('products').select('*').order('sort_order', { ascending: true }),
    supabase.from('product_variants').select('*').order('sort_order', { ascending: true }),
    supabase
      .from('product_images')
      .select('id, product_id, variant_id, storage_path, alt_text, is_primary, created_at')
      .order('created_at', { ascending: false }),
  ]);

  const productRows = (products ?? []) as ProductRow[];
  const variantRows = (variants ?? []) as ProductVariantRow[];
  const imageRows = (uploadedImages ?? []) as Array<
    Pick<
      ProductImageRow,
      'id' | 'product_id' | 'variant_id' | 'storage_path' | 'alt_text' | 'is_primary' | 'created_at'
    >
  >;
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');

  return (
    <AdminShell adminEmail={admin.email}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-espresso">Products, Variants &amp; Images</h1>
          <p className="mt-1 text-sm text-espresso/70">
            Add new products or variants, hide or delete items, update stock and prices, and
            replace the photo for any specific product or variant. Every change asks for
            confirmation before saving.
          </p>
        </div>
      </div>

      {/* Add a Brand-New Product (4th, 5th, etc.) */}
      <details className="mt-6 rounded-2xl border-2 border-espresso/20 bg-surface p-4 sm:p-5">
        <summary className="min-h-[40px] cursor-pointer list-none text-sm font-semibold text-espresso">
          + Add New Product
        </summary>
        <ConfirmActionForm
          action={createProductAction}
          confirmTitle="Add New Product"
          confirmDescription="This will create the product and its first sellable variant on the live store."
          confirmButtonLabel="Confirm & Create Product"
          className="mt-4 space-y-4 border-t border-border-warm pt-4"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs">
              <span className="font-semibold text-espresso">Product Name *</span>
              <input
                type="text"
                name="name"
                required
                placeholder="e.g. Alum Foot Spray"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
              />
            </label>
            <label className="text-xs">
              <span className="font-semibold text-espresso">URL Slug (optional)</span>
              <input
                type="text"
                name="slug"
                placeholder="auto-generated if empty"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 font-mono text-base sm:text-xs"
              />
            </label>
            <label className="text-xs">
              <span className="font-semibold text-espresso">Category *</span>
              <select
                name="category"
                defaultValue="accessory"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
              >
                <option value="roll-on">Roll-On Stick</option>
                <option value="body-bar">Body Deo Bar</option>
                <option value="spray-deo">Spray Deo</option>
                <option value="bundle">Bundle / Kit</option>
                <option value="accessory">Accessory / Other</option>
              </select>
            </label>
            <label className="text-xs sm:col-span-2">
              <span className="font-semibold text-espresso">Short Subtitle *</span>
              <input
                type="text"
                name="subtitle"
                required
                placeholder="Short one-line description shown on cards"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
              />
            </label>
            <label className="text-xs">
              <span className="font-semibold text-espresso">Country of Origin</span>
              <input
                type="text"
                name="countryOfOrigin"
                defaultValue="India"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
              />
            </label>
            <label className="text-xs sm:col-span-2 lg:col-span-3">
              <span className="font-semibold text-espresso">Description</span>
              <textarea
                name="description"
                rows={2}
                placeholder="Plain, factual product description"
                className="mt-1 w-full rounded-xl border border-border-warm bg-white px-3 py-2 text-base sm:text-xs"
              />
            </label>
            <label className="text-xs sm:col-span-2">
              <span className="font-semibold text-espresso">Ingredients (comma separated)</span>
              <input
                type="text"
                name="ingredients"
                defaultValue="Potassium Alum (Phitkari)"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
              />
            </label>
            <label className="flex min-h-[44px] items-center gap-2 self-end text-xs font-medium text-espresso">
              <input type="checkbox" name="isBestseller" className="h-4 w-4" />
              Mark as Bestseller
            </label>
          </div>

          <div className="rounded-xl border border-border-warm bg-cream/60 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso/65">
              First Variant Details (Required so customers can buy it)
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <label className="text-xs lg:col-span-2">
                <span className="font-semibold text-espresso">Variant Title *</span>
                <input
                  type="text"
                  name="variantTitle"
                  required
                  placeholder="e.g. Single (100ml)"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-border-warm bg-white px-2.5 text-base sm:text-xs"
                />
              </label>
              <label className="text-xs">
                <span className="font-semibold text-espresso">SKU *</span>
                <input
                  type="text"
                  name="variantSku"
                  required
                  placeholder="ALM-FT-100"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-border-warm bg-white px-2.5 font-mono text-base uppercase sm:text-xs"
                />
              </label>
              <label className="text-xs">
                <span className="font-semibold text-espresso">Price (₹) *</span>
                <input
                  type="number"
                  inputMode="numeric"
                  name="priceRupees"
                  min={1}
                  required
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-border-warm bg-white px-2.5 text-base sm:text-xs"
                />
              </label>
              <label className="text-xs">
                <span className="font-semibold text-espresso">MRP (₹) *</span>
                <input
                  type="number"
                  inputMode="numeric"
                  name="mrpRupees"
                  min={1}
                  required
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-border-warm bg-white px-2.5 text-base sm:text-xs"
                />
              </label>
              <label className="text-xs">
                <span className="font-semibold text-espresso">Stock *</span>
                <input
                  type="number"
                  inputMode="numeric"
                  name="stockQty"
                  min={0}
                  defaultValue={25}
                  required
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-border-warm bg-white px-2.5 text-base sm:text-xs"
                />
              </label>
            </div>
            <input type="hidden" name="packQuantity" value="1" />
            <input type="hidden" name="netWeightG" value="100" />
          </div>

          <button
            type="submit"
            className="min-h-[44px] cursor-pointer rounded-full bg-espresso px-6 text-xs font-semibold text-cream hover:bg-terracotta"
          >
            Save Changes
          </button>
        </ConfirmActionForm>
      </details>

      {/* Existing Products List */}
      <div className="mt-6 space-y-6">
        {productRows.map((product) => {
          const pVariants = variantRows.filter((v) => v.product_id === product.id);
          const pImages = imageRows.filter((img) => img.product_id === product.id);
          const primaryUploaded = pImages.find((img) => img.is_primary);
          const coverPhotoSrc =
            getStoragePublicUrl(supabaseUrl, primaryUploaded?.storage_path) ??
            getDefaultAdminPhoto(product.category);

          return (
            <section
              key={product.id}
              className={`rounded-2xl border bg-surface p-4 sm:p-5 ${
                product.is_active ? 'border-border-warm' : 'border-dashed border-terracotta/50 opacity-85'
              }`}
            >
              {/* Product header */}
              <div className="flex flex-col gap-4 border-b border-border-warm pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <div
                    className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border-warm"
                    style={{ backgroundColor: getAdminProductFrameBg(coverPhotoSrc) }}
                  >
                    <Image
                      src={coverPhotoSrc}
                      alt={product.name}
                      fill
                      sizes="64px"
                      className="object-contain object-center"
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-espresso">{product.name}</h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          product.is_active
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {product.is_active ? 'Active' : 'Hidden'}
                      </span>
                    </div>
                    <p className="text-xs text-espresso/60">
                      /{product.slug} · {product.category} · {pVariants.length} variant
                      {pVariants.length === 1 ? '' : 's'}
                    </p>
                    <p className="mt-1 text-xs text-espresso/75">{product.subtitle}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <ConfirmActionForm
                    action={toggleProductActiveAction}
                    confirmTitle={
                      product.is_active ? `Hide "${product.name}"?` : `Activate "${product.name}"?`
                    }
                    confirmDescription={
                      product.is_active
                        ? 'Customers will no longer see this product on the storefront until re-activated.'
                        : 'This product will become visible on the storefront.'
                    }
                    confirmButtonLabel={product.is_active ? 'Confirm & Hide' : 'Confirm & Activate'}
                    destructive={product.is_active}
                  >
                    <input type="hidden" name="productId" value={product.id} />
                    <input type="hidden" name="nextActive" value={String(!product.is_active)} />
                    <button
                      type="submit"
                      className="min-h-[40px] cursor-pointer rounded-full border border-border-warm bg-white px-4 text-xs font-medium text-espresso hover:border-espresso"
                    >
                      {product.is_active ? 'Hide Product' : 'Activate'}
                    </button>
                  </ConfirmActionForm>

                  <ConfirmActionForm
                    action={deleteProductAction}
                    confirmTitle={`Delete "${product.name}"?`}
                    confirmDescription="Permanently deletes this product, its variants, and its uploaded images. Blocked automatically if past orders exist (hide it instead)."
                    confirmButtonLabel="Confirm Delete Product"
                    destructive
                  >
                    <input type="hidden" name="productId" value={product.id} />
                    <button
                      type="submit"
                      className="min-h-[40px] cursor-pointer rounded-full border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      Delete Product
                    </button>
                  </ConfirmActionForm>
                </div>
              </div>

              {/* Edit product text details */}
              <details className="mt-3 rounded-xl border border-border-warm bg-cream/40 px-3.5 py-2.5">
                <summary className="cursor-pointer list-none text-xs font-semibold text-espresso/85">
                  Edit Product Details (Name, Subtitle, Description)
                </summary>
                <ConfirmActionForm
                  action={updateProductDetailsAction}
                  confirmTitle={`Update Details for "${product.name}"`}
                  confirmDescription="Changes apply to the product card and product page."
                  confirmButtonLabel="Confirm & Save Changes"
                  className="mt-3 grid gap-3 sm:grid-cols-2"
                >
                  <input type="hidden" name="productId" value={product.id} />
                  <label className="text-xs">
                    <span className="font-medium text-espresso/75">Product Name</span>
                    <input
                      type="text"
                      name="name"
                      required
                      defaultValue={product.name}
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-border-warm bg-white px-3 text-base sm:text-xs"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-espresso/75">Subtitle</span>
                    <input
                      type="text"
                      name="subtitle"
                      defaultValue={product.subtitle}
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-border-warm bg-white px-3 text-base sm:text-xs"
                    />
                  </label>
                  <label className="text-xs sm:col-span-2">
                    <span className="font-medium text-espresso/75">Description</span>
                    <textarea
                      name="description"
                      rows={3}
                      defaultValue={product.description}
                      className="mt-1 w-full rounded-lg border border-border-warm bg-white px-3 py-2 text-base sm:text-xs"
                    />
                  </label>
                  <label className="flex min-h-[40px] items-center gap-2 text-xs text-espresso">
                    <input
                      type="checkbox"
                      name="isBestseller"
                      defaultChecked={product.is_bestseller}
                      className="h-4 w-4"
                    />
                    Show Bestseller badge
                  </label>
                  <div className="flex sm:justify-end">
                    <button
                      type="submit"
                      className="min-h-[40px] cursor-pointer rounded-full bg-espresso px-5 text-xs font-semibold text-cream hover:bg-terracotta"
                    >
                      Save Changes
                    </button>
                  </div>
                </ConfirmActionForm>
              </details>

              {/* Variants inside this product */}
              <div className="mt-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-espresso/65">
                  Variants / Sub-Products ({pVariants.length})
                </p>

                {pVariants.map((variant) => {
                  const isLowStock = variant.stock_qty <= variant.low_stock_threshold;
                  const customVariantUrl = getStoragePublicUrl(supabaseUrl, variant.image_path);
                  const displayThumb =
                    customVariantUrl ?? getDefaultAdminPhoto(product.category, variant.title);

                  return (
                    <div
                      key={variant.id}
                      className={`rounded-xl border p-3 ${
                        !variant.is_active
                          ? 'border-dashed border-amber-300 bg-amber-50/40'
                          : isLowStock
                            ? 'border-terracotta/50 bg-terracotta/5'
                            : 'border-border-warm bg-cream/60'
                      }`}
                    >
                      <ConfirmActionForm
                        action={updateVariantInventoryAction}
                        confirmTitle={`Update ${product.name} — ${variant.title}`}
                        confirmDescription="Review the updated stock and INR prices before saving to the live store."
                        confirmButtonLabel="Confirm & Save Changes"
                        className="grid gap-3 sm:grid-cols-12 sm:items-end"
                      >
                        <input type="hidden" name="variantId" value={variant.id} />
                        <div className="flex min-w-0 items-center gap-3 sm:col-span-4">
                          <div
                            className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border-warm"
                            style={{ backgroundColor: getAdminProductFrameBg(displayThumb) }}
                          >
                            <Image
                              src={displayThumb}
                              alt={`${product.name} — ${variant.title}`}
                              fill
                              sizes="48px"
                              className="object-contain object-center"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-espresso">
                              {variant.title}
                              {!variant.is_active && (
                                <span className="ml-2 rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-950">
                                  Hidden
                                </span>
                              )}
                              {variant.is_active && isLowStock && (
                                <span className="ml-2 rounded-full bg-terracotta/15 px-2 py-0.5 text-[10px] font-bold uppercase text-terracotta">
                                  Low
                                </span>
                              )}
                            </p>
                            <p className="truncate font-mono text-[11px] text-espresso/60">
                              {variant.sku}
                              {customVariantUrl ? ' · Custom Photo' : ''}
                            </p>
                          </div>
                        </div>

                        <label className="text-xs sm:col-span-2">
                          <span className="text-espresso/70">Stock</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            name="stockQty"
                            min={0}
                            defaultValue={variant.stock_qty}
                            className="mt-1 min-h-[42px] w-full rounded-lg border border-border-warm bg-white px-2.5 text-base sm:text-sm"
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
                            className="mt-1 min-h-[42px] w-full rounded-lg border border-border-warm bg-white px-2.5 text-base sm:text-sm"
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
                            className="mt-1 min-h-[42px] w-full rounded-lg border border-border-warm bg-white px-2.5 text-base sm:text-sm"
                          />
                        </label>
                        <button
                          type="submit"
                          className="min-h-[42px] cursor-pointer rounded-lg bg-espresso px-3 text-xs font-semibold text-cream hover:bg-terracotta sm:col-span-2"
                        >
                          Save Changes
                        </button>
                      </ConfirmActionForm>

                      <div className="mt-2.5 flex flex-wrap gap-2 border-t border-border-warm/60 pt-2.5">
                        <ConfirmActionForm
                          action={toggleVariantActiveAction}
                          confirmTitle={`${variant.is_active ? 'Hide' : 'Show'} variant "${variant.title}"?`}
                          confirmDescription={
                            variant.is_active
                              ? 'Customers will no longer see or buy this variant on the storefront.'
                              : 'This variant will become visible and buyable again.'
                          }
                          confirmButtonLabel={variant.is_active ? 'Confirm Hide' : 'Confirm Show'}
                          destructive={variant.is_active}
                        >
                          <input type="hidden" name="variantId" value={variant.id} />
                          <input type="hidden" name="nextActive" value={String(!variant.is_active)} />
                          <button
                            type="submit"
                            className="min-h-[34px] cursor-pointer rounded-full border border-border-warm bg-white px-3 text-[11px] font-medium text-espresso hover:border-espresso"
                          >
                            {variant.is_active ? 'Hide Variant' : 'Show Variant'}
                          </button>
                        </ConfirmActionForm>

                        {customVariantUrl && (
                          <ConfirmActionForm
                            action={resetVariantImageAction}
                            confirmTitle={`Reset Photo for "${variant.title}"?`}
                            confirmDescription="Reverts this variant back to the built-in default product photo."
                            confirmButtonLabel="Confirm Reset"
                          >
                            <input type="hidden" name="variantId" value={variant.id} />
                            <button
                              type="submit"
                              className="min-h-[34px] cursor-pointer rounded-full border border-border-warm bg-white px-3 text-[11px] font-medium text-espresso hover:border-espresso"
                            >
                              Reset Photo
                            </button>
                          </ConfirmActionForm>
                        )}

                        <ConfirmActionForm
                          action={deleteVariantAction}
                          confirmTitle={`Delete variant "${variant.title}"?`}
                          confirmDescription="Permanently deletes this variant. Blocked automatically if past orders exist (use Hide Variant instead)."
                          confirmButtonLabel="Confirm Delete"
                          destructive
                        >
                          <input type="hidden" name="variantId" value={variant.id} />
                          <button
                            type="submit"
                            className="min-h-[34px] cursor-pointer rounded-full border border-red-200 bg-red-50 px-3 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                          >
                            Delete Variant
                          </button>
                        </ConfirmActionForm>
                      </div>
                    </div>
                  );
                })}

                {/* Add new variant inside this product */}
                <details className="rounded-xl border border-dashed border-border-warm bg-white/70 px-3.5 py-2.5">
                  <summary className="cursor-pointer list-none text-xs font-semibold text-espresso">
                    + Add New Variant to {product.name}
                  </summary>
                  <ConfirmActionForm
                    action={createVariantAction}
                    confirmTitle={`Add Variant to ${product.name}`}
                    confirmDescription="Adds a new buyable option under this product."
                    confirmButtonLabel="Confirm & Save Changes"
                    className="mt-3 grid gap-2.5 sm:grid-cols-3 lg:grid-cols-6 sm:items-end"
                  >
                    <input type="hidden" name="productId" value={product.id} />
                    <label className="text-xs lg:col-span-2">
                      <span className="text-espresso/75">Title *</span>
                      <input
                        type="text"
                        name="title"
                        required
                        placeholder="e.g. Neem / Pack of 2"
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-border-warm bg-white px-2.5 text-base sm:text-xs"
                      />
                    </label>
                    <label className="text-xs">
                      <span className="text-espresso/75">SKU *</span>
                      <input
                        type="text"
                        name="sku"
                        required
                        placeholder="ALC-NEW-01"
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-border-warm bg-white px-2.5 font-mono text-base uppercase sm:text-xs"
                      />
                    </label>
                    <label className="text-xs">
                      <span className="text-espresso/75">Price (₹) *</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        name="priceRupees"
                        min={1}
                        required
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-border-warm bg-white px-2.5 text-base sm:text-xs"
                      />
                    </label>
                    <label className="text-xs">
                      <span className="text-espresso/75">MRP (₹) *</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        name="mrpRupees"
                        min={1}
                        required
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-border-warm bg-white px-2.5 text-base sm:text-xs"
                      />
                    </label>
                    <label className="text-xs">
                      <span className="text-espresso/75">Stock *</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        name="stockQty"
                        min={0}
                        defaultValue={20}
                        required
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-border-warm bg-white px-2.5 text-base sm:text-xs"
                      />
                    </label>
                    <input type="hidden" name="packQuantity" value="1" />
                    <input type="hidden" name="netWeightG" value="60" />
                    <input
                      type="hidden"
                      name="variantGroup"
                      value={product.category === 'roll-on' ? 'infusion' : 'pack'}
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] cursor-pointer rounded-full bg-espresso px-4 text-xs font-semibold text-cream hover:bg-terracotta sm:col-span-3 lg:col-span-6 lg:w-fit"
                    >
                      Save Changes
                    </button>
                  </ConfirmActionForm>
                </details>
              </div>

              {/* Uploaded Gallery with Set Active For... + Delete */}
              {pImages.length > 0 && (
                <div className="mt-5 border-t border-border-warm pt-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-espresso/65">
                    Uploaded Gallery ({pImages.length})
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {pImages.map((img) => {
                      const imgUrl = getStoragePublicUrl(supabaseUrl, img.storage_path) ?? '';
                      const assignedVariants = pVariants.filter(
                        (v) => v.image_path === img.storage_path,
                      );
                      return (
                        <div
                          key={img.id}
                          className="flex flex-col justify-between overflow-hidden rounded-xl border border-border-warm bg-cream/60 p-2.5"
                        >
                          <div>
                            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-white">
                              <Image
                                src={imgUrl}
                                alt={img.alt_text || `${product.name} uploaded image`}
                                fill
                                sizes="(max-width: 640px) 90vw, 200px"
                                className="object-contain object-center"
                              />
                            </div>
                            <p className="mt-2 truncate text-[11px] font-medium text-espresso/80">
                              {img.alt_text || 'Uploaded image'}
                            </p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {img.is_primary && (
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                                  Product Cover
                                </span>
                              )}
                              {assignedVariants.map((av) => (
                                <span
                                  key={av.id}
                                  className="rounded-full bg-espresso/10 px-2 py-0.5 text-[10px] font-bold text-espresso"
                                >
                                  Active: {av.title}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="mt-2.5 space-y-2">
                            <ConfirmActionForm
                              action={setActiveProductImageAction}
                              confirmTitle="Replace Active Photo?"
                              confirmDescription="This uploaded image will replace the selected product or variant photo on the live storefront."
                              confirmButtonLabel="Confirm & Replace"
                              className="flex gap-1.5"
                            >
                              <input type="hidden" name="productId" value={product.id} />
                              <input type="hidden" name="imageId" value={img.id} />
                              <input type="hidden" name="storagePath" value={img.storage_path} />
                              <select
                                name="target"
                                defaultValue={img.variant_id || 'product'}
                                className="min-h-[34px] min-w-0 flex-1 rounded-lg border border-border-warm bg-white px-2 text-[11px]"
                              >
                                <option value="product">Product Cover</option>
                                {pVariants.map((v) => (
                                  <option key={v.id} value={v.id}>
                                    Variant: {v.title}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="submit"
                                className="min-h-[34px] cursor-pointer rounded-full bg-espresso px-2.5 text-[11px] font-semibold text-cream hover:bg-terracotta"
                              >
                                Use
                              </button>
                            </ConfirmActionForm>

                            <ConfirmActionForm
                              action={deleteProductImageAction}
                              confirmTitle="Delete Uploaded Image?"
                              confirmDescription="Removes the image from Supabase Storage, deletes the gallery entry, and resets any variant currently using it back to the default photo."
                              confirmButtonLabel="Confirm Delete"
                              destructive
                            >
                              <input type="hidden" name="imageId" value={img.id} />
                              <input type="hidden" name="storagePath" value={img.storage_path} />
                              <button
                                type="submit"
                                className="min-h-[34px] w-full cursor-pointer rounded-full border border-red-200 bg-red-50 px-3 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                              >
                                Delete
                              </button>
                            </ConfirmActionForm>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Upload / Replace specific product or variant image */}
              <ConfirmActionForm
                action={uploadProductImageAction}
                confirmTitle={`Upload & Apply Image (${product.name})`}
                confirmDescription="Uploads the photo and assigns it to the target you selected below."
                confirmButtonLabel="Confirm & Upload"
                className="mt-4 space-y-3 border-t border-border-warm pt-4 text-xs"
              >
                <input type="hidden" name="productId" value={product.id} />
                <p className="font-semibold text-espresso">Upload or Replace Image</p>
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <select
                    name="target"
                    defaultValue="product"
                    aria-label="Choose which product or variant photo to replace"
                    className="min-h-[44px] rounded-xl border border-border-warm bg-white px-3 text-base sm:w-56 sm:text-xs"
                  >
                    <option value="product">Product Cover (default)</option>
                    {pVariants.map((v) => (
                      <option key={v.id} value={v.id}>
                        Replace: {v.title}
                      </option>
                    ))}
                  </select>

                  <input
                    type="file"
                    name="image"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    required
                    className="w-full max-w-full cursor-pointer text-xs text-espresso/75 file:mr-3 file:min-h-[44px] file:cursor-pointer file:rounded-full file:border file:border-border-warm file:bg-white file:px-4 file:py-2 file:text-xs file:font-semibold file:text-espresso file:transition-colors hover:file:border-espresso hover:file:bg-espresso hover:file:text-cream sm:w-auto"
                  />

                  <input
                    type="text"
                    name="altText"
                    placeholder="Image description (alt text)"
                    className="min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 py-2 text-base sm:w-56 sm:text-xs"
                  />

                  <button
                    type="submit"
                    className="min-h-[44px] cursor-pointer rounded-full bg-espresso px-5 py-2 text-xs font-semibold text-cream transition-colors hover:bg-terracotta"
                  >
                    Upload Image
                  </button>
                </div>
                <label className="inline-flex min-h-[36px] items-center gap-2 text-xs text-espresso/80">
                  <input type="checkbox" name="setAsActive" defaultChecked className="h-4 w-4" />
                  Set as active photo immediately on the live store
                </label>
              </ConfirmActionForm>
            </section>
          );
        })}
      </div>
    </AdminShell>
  );
}
