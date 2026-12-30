'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import type { CheckoutMode, ProductWithVariants, ReviewRow, StoreSettingsRow } from '@alcamist/shared';
import { CLAIM_VERIFICATION_LABEL } from '@alcamist/shared/constants';
import { computeDiscountPercent, formatInr } from '@alcamist/shared/money';
import { getVividTheme } from '@/lib/brand-theme';
import { useCartStore } from '@/lib/cart-store';
import { getIngredientPhotoPath } from '@/lib/ingredient-photos';
import { Breadcrumbs } from './Breadcrumbs';
import { ProductArtwork } from './ProductArtwork';

function getRelatedGuides(category: string) {
  if (category === 'bar' || category === 'body-bar') {
    return [
      { href: '/guides/how-to-store-solid-deo-bars', label: 'How to store solid deo bars in humid weather' },
      { href: '/guides/what-is-potassium-alum-phitkari', label: 'What is potassium alum (phitkari)?' },
      { href: '/guides/how-to-patch-test-mineral-care', label: 'How to patch test before daily use' },
    ];
  }
  if (category === 'spray') {
    return [
      { href: '/guides/alum-spray-deo-vs-roll-on-stick', label: 'Alum Spray Deo vs. Crystal Roll-On Stick' },
      { href: '/guides/building-a-minimal-daily-routine', label: 'Building a minimal daily routine for humid weather' },
      { href: '/guides/potassium-alum-vs-antiperspirant', label: 'Potassium alum deodorant vs. antiperspirant' },
    ];
  }
  return [
    { href: '/guides/getting-started-with-phitkari-care', label: 'Getting started with phitkari personal care' },
    { href: '/guides/alum-spray-deo-vs-roll-on-stick', label: 'Alum Spray Deo vs. Crystal Roll-On Stick' },
    { href: '/guides/how-to-patch-test-mineral-care', label: 'How to patch test before daily use' },
  ];
}

export function ProductDetailClient({
  product,
  reviews,
  settings,
  initialVariantId,
  checkoutMode = 'prebooking',
}: {
  product: ProductWithVariants;
  reviews: ReviewRow[];
  settings: StoreSettingsRow;
  initialVariantId?: string;
  checkoutMode?: CheckoutMode;
}) {
  const isPrebooking = checkoutMode === 'prebooking';
  const addItem = useCartStore((s) => s.addItem);
  const defaultVariant =
    product.variants.find((v) => v.is_default) ?? product.variants[0]!;
  const resolvedInitial =
    (initialVariantId ? product.variants.find((v) => v.id === initialVariantId) : undefined) ??
    defaultVariant;
  const [selectedVariantId, setSelectedVariantId] = useState(resolvedInitial.id);
  const [quantity, setQuantity] = useState(1);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? defaultVariant;
  const theme = getVividTheme(product.category, selectedVariant.title);

  const supabaseBase = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
  const toPublicUrl = (p: string | null | undefined) => {
    if (!p) return null;
    if (p.startsWith('http://') || p.startsWith('https://')) return p;
    return supabaseBase
      ? `${supabaseBase}/storage/v1/object/public/product-images/${p.replace(/^\/+/, '')}`
      : null;
  };
  const primaryImg = product.images?.find((img) => img.is_primary);
  const customImageSrc =
    toPublicUrl(selectedVariant.image_path) ?? toPublicUrl(primaryImg?.storage_path);

  const discountPct = computeDiscountPercent(
    selectedVariant.mrp_paise,
    selectedVariant.price_paise,
  );
  const inStock = selectedVariant.stock_qty > 0;
  const lowStock = inStock && selectedVariant.stock_qty <= selectedVariant.low_stock_threshold;

  const addSelectedToCart = () => {
    addItem(
      {
        variantId: selectedVariant.id,
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        variantTitle: selectedVariant.title,
        category: product.category,
        sku: selectedVariant.sku,
        packQuantity: selectedVariant.pack_quantity,
        mrpPaise: selectedVariant.mrp_paise,
        pricePaise: selectedVariant.price_paise,
        maxStock: selectedVariant.stock_qty,
      },
      quantity,
    );
  };

  const realReviews = reviews.filter((r) => !r.is_placeholder);
  const relatedGuides = getRelatedGuides(product.category);
  const breadcrumbTone = theme.text === '#FFFFFF' ? 'light' : 'dark';

  return (
    <div>
      {/* Full-bleed vivid hero section matching variant colour */}
      <section className="overflow-x-clip" style={{ background: theme.gradient, color: theme.text }}>
        <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-6">
          <Breadcrumbs
            tone={breadcrumbTone}
            items={[
              { name: 'Home', href: '/' },
              { name: product.name, href: `/products/${product.slug}` },
            ]}
          />
        </div>
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:gap-10 sm:px-6 sm:py-10 lg:grid-cols-12 lg:items-center lg:py-14">
          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-[420px]">
              <div className="mb-3 flex flex-wrap gap-2">
                {product.is_bestseller && (
                  <span
                    className="rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em]"
                    style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
                  >
                    Bestseller
                  </span>
                )}
                {discountPct > 0 && (
                  <span className="rounded-full bg-[#B6F000] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#0B0B0F]">
                    Save {discountPct}%
                  </span>
                )}
              </div>

              <div key={selectedVariant.id} className="alcamist-pdp-swap">
                <ProductArtwork
                  category={product.category}
                  variantTitle={selectedVariant.title}
                  imageSrc={customImageSrc}
                  transparentStage
                  priority
                  sizes="(max-width: 640px) 92vw, 420px"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em]" style={{ color: theme.mutedText }}>
              {product.category.replace('-', ' ')} · Made in {product.country_of_origin}
            </p>
            <h1 className="mt-2 break-words font-display text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-5xl lg:text-6xl">
              {product.name}
            </h1>
            <p className="mt-3 text-base font-medium" style={{ color: theme.mutedText }}>
              {product.subtitle}
            </p>

            <div className="mt-6 flex flex-wrap items-baseline gap-3">
              <span className="text-4xl font-extrabold">
                {formatInr(selectedVariant.price_paise)}
              </span>
              {selectedVariant.mrp_paise > selectedVariant.price_paise && (
                <span className="text-base font-semibold line-through opacity-75">
                  MRP {formatInr(selectedVariant.mrp_paise)}
                </span>
              )}
            </div>
            {isPrebooking ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#0B0B0F]">
                  Pre-book now · Pay later · ₹0 due today
                </span>
                <span className="text-xs font-semibold" style={{ color: theme.mutedText }}>
                  Free delivery above {formatInr(settings.free_shipping_threshold_paise)}
                </span>
              </div>
            ) : (
              <p className="mt-1 text-xs font-semibold" style={{ color: theme.mutedText }}>
                Free delivery above {formatInr(settings.free_shipping_threshold_paise)} ·{' '}
                {formatInr(settings.flat_shipping_fee_paise)} otherwise · No COD
              </p>
            )}

            {/* Variant switcher pills */}
            <div className="mt-7">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-[0.12em]">
                <span>Select {selectedVariant.variant_group}</span>
                <span className="font-mono font-semibold opacity-75">{selectedVariant.sku}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const isSelected = variant.id === selectedVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setQuantity(1);
                      }}
                      className="min-h-[44px] rounded-full px-5 py-2.5 text-sm font-extrabold transition-transform [@media(hover:hover)]:hover:scale-[1.03]"
                      style={{
                        backgroundColor: isSelected ? theme.buttonBg : theme.chipBg,
                        color: isSelected ? theme.buttonText : theme.text,
                        border: `1.5px solid ${isSelected ? theme.buttonBg : theme.chipBorder}`,
                      }}
                      aria-pressed={isSelected}
                    >
                      {variant.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <div
                className="inline-flex items-center rounded-full"
                style={{ backgroundColor: theme.chipBg, border: `1.5px solid ${theme.chipBorder}` }}
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="inline-flex h-11 w-11 items-center justify-center"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-8 text-center text-sm font-extrabold">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(selectedVariant.stock_qty, 1), 20, q + 1))
                  }
                  className="inline-flex h-11 w-11 items-center justify-center"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <span className="text-xs font-bold">
                {!inStock
                  ? 'Out of stock'
                  : lowStock
                    ? `Only ${selectedVariant.stock_qty} left`
                    : `${selectedVariant.stock_qty} in stock`}
              </span>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={addSelectedToCart}
                disabled={!inStock}
                className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-extrabold uppercase tracking-[0.06em] transition-transform sm:w-auto sm:min-w-[260px] [@media(hover:hover)]:hover:scale-[1.02] disabled:opacity-45"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
              >
                <ShoppingBag className="h-4 w-4 shrink-0" />
                {inStock
                  ? `Add to Cart · ${formatInr(selectedVariant.price_paise * quantity)}`
                  : 'Sold Out'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Crisp white details section */}
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-7">
            <section>
              <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
                Product Highlights
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {(product.benefit_pills ?? []).map((pill) => (
                  <span
                    key={pill.label}
                    className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#0B0B0F] bg-white px-3.5 py-1.5 text-xs font-bold text-[#0B0B0F]"
                    title={pill.note}
                  >
                    {pill.status === 'verified' ? (
                      <Check className="h-3.5 w-3.5 text-[#00875A]" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5 text-[#FF4D5A]" />
                    )}
                    {pill.label}
                    {pill.status === 'needs_verification' && (
                      <span className="rounded-full bg-[#B6F000] px-2 py-0.5 text-[10px] font-extrabold text-[#0B0B0F]">
                        {CLAIM_VERIFICATION_LABEL}
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </section>

            <section>
              <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
                About
              </h2>
              <p className="mt-2 text-base leading-relaxed text-[#0B0B0F]/80">
                {product.description}
              </p>
            </section>

            <section>
              <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
                Key Ingredients
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <div className="relative h-16 w-16 shrink-0 rounded-2xl border border-black/10 bg-[#F4F5F7] p-1.5">
                  <Image
                    src={
                      product.category === 'roll-on'
                        ? getIngredientPhotoPath(
                            theme.id === 'aloe' ||
                              theme.id === 'turmeric' ||
                              theme.id === 'rose' ||
                              theme.id === 'charcoal'
                              ? theme.id
                              : 'crystal',
                          )
                        : '/images/ingredients/crystal.webp'
                    }
                    alt={`${selectedVariant.title} key ingredient`}
                    fill
                    sizes="64px"
                    className="object-contain p-1"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {(product.ingredients ?? []).map((ing) => (
                    <span
                      key={ing}
                      className="rounded-full bg-[#0B0B0F] px-3.5 py-1.5 text-xs font-bold text-white"
                    >
                      {ing}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
                How to Use
              </h2>
              <p className="mt-2 text-base leading-relaxed text-[#0B0B0F]/80">
                {product.usage_notes}
              </p>
            </section>
          </div>

          <aside className="space-y-4 lg:col-span-5">
            <div className="grid gap-4 rounded-3xl bg-[#0B0B0F] p-6 text-white">
              <div className="flex items-start gap-3">
                <Truck className="mt-0.5 h-5 w-5 shrink-0 text-[#B6F000]" />
                <div>
                  <p className="font-bold">Local Delivery Updates</p>
                  <p className="text-xs text-white/75">
                  Live status &amp; delivery details on Track Order
                </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#B6F000]" />
                <div>
                  <p className="font-bold">
                    {isPrebooking ? 'Pre-book now · Pay later' : 'Secure Online Payment'}
                  </p>
                  <p className="text-xs text-white/75">
                    {isPrebooking
                      ? "₹0 due today — we'll contact you by call/WhatsApp to confirm your order."
                      : 'UPI, Cards & Netbanking. No COD.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border-2 border-[#0B0B0F]/15 p-5 text-xs text-[#0B0B0F]/75">
              <p>
                <strong>MRP:</strong> {formatInr(selectedVariant.mrp_paise)} ·{' '}
                <strong>Net Qty:</strong>{' '}
                {selectedVariant.net_weight_g ? `${selectedVariant.net_weight_g}g` : 'See pack'} ·{' '}
                <strong>Country of Origin:</strong> {product.country_of_origin}
              </p>
              {settings.seller_legal_name && (
                <p className="mt-1.5">
                  <strong>Marketed &amp; Sold by:</strong> {settings.seller_legal_name}
                </p>
              )}
            </div>
          </aside>
        </div>

        {/* Related Care Guides internal cross-links */}
        <section className="mt-12 rounded-3xl border-2 border-[#0B0B0F] bg-[#F5F5F7] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#0B0B0F]" />
              <h2 className="font-display text-xl font-extrabold text-[#0B0B0F] sm:text-2xl">
                Related Care Guides
              </h2>
            </div>
            <Link
              href="/guides"
              className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#0B0B0F] underline underline-offset-4 hover:opacity-70"
            >
              View all guides
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {relatedGuides.map((guide) => (
              <Link
                key={guide.href}
                href={guide.href}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3.5 text-sm font-bold text-[#0B0B0F] transition-transform duration-200 hover:-translate-y-0.5"
              >
                <span className="leading-snug">{guide.label}</span>
                <ArrowRight className="h-4 w-4 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>

        {/* Approved Reviews — hidden completely until real approved reviews exist */}
        {realReviews.length > 0 && (
          <section className="mt-16 border-t border-black/10 pt-12">
            <h2 className="font-display text-3xl font-extrabold text-[#0B0B0F]">
              Customer Reviews
            </h2>

            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {realReviews.map((review) => (
                <article
                  key={review.id}
                  className="flex flex-col rounded-3xl border-2 border-[#0B0B0F] p-5"
                >
                  <div className="flex gap-0.5 text-[#0B0B0F]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${i < review.rating ? 'fill-current' : 'opacity-25'}`}
                      />
                    ))}
                  </div>
                  <p className="mt-3 flex-1 text-sm font-medium leading-relaxed text-[#0B0B0F]/85">
                    {review.body}
                  </p>
                  <p className="mt-4 text-xs font-bold text-[#0B0B0F]/65">
                    {review.author_name}
                    {review.author_city ? ` · ${review.author_city}` : ''}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
