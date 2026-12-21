'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import {
  CLAIM_VERIFICATION_LABEL,
  computeDiscountPercent,
  formatInr,
  type ProductWithVariants,
  type ReviewRow,
  type StoreSettingsRow,
} from '@alcamist/shared';
import { getVividTheme } from '@/lib/brand-theme';
import { useCartStore } from '@/lib/cart-store';
import { ProductArtwork } from './ProductArtwork';

export function ProductDetailClient({
  product,
  reviews,
  settings,
}: {
  product: ProductWithVariants;
  reviews: ReviewRow[];
  settings: StoreSettingsRow;
}) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const defaultVariant =
    product.variants.find((v) => v.is_default) ?? product.variants[0]!;
  const [selectedVariantId, setSelectedVariantId] = useState(defaultVariant.id);
  const [quantity, setQuantity] = useState(1);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? defaultVariant;
  const theme = getVividTheme(product.category, selectedVariant.title);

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

  const handleBuyNow = () => {
    addSelectedToCart();
    router.push('/checkout');
  };

  return (
    <div>
      {/* Full-bleed vivid hero section matching variant colour */}
      <section style={{ background: theme.gradient, color: theme.text }}>
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-16">
          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-[420px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedVariant.id}
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 1.04 }}
                  transition={{ duration: 0.28 }}
                >
                  <ProductArtwork
                    category={product.category}
                    variantTitle={selectedVariant.title}
                    transparentStage
                  />
                </motion.div>
              </AnimatePresence>

              <div className="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-2">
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
            </div>
          </div>

          <div className="lg:col-span-6">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em]" style={{ color: theme.mutedText }}>
              {product.category.replace('-', ' ')} · Made in {product.country_of_origin}
            </p>
            <h1 className="mt-2 font-display text-4xl font-extrabold leading-tight tracking-[-0.03em] sm:text-6xl">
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
            <p className="mt-1 text-xs font-semibold" style={{ color: theme.mutedText }}>
              Free prepaid shipping above {formatInr(settings.free_shipping_threshold_paise)} ·{' '}
              {formatInr(settings.flat_shipping_fee_paise)} otherwise · No COD
            </p>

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

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={addSelectedToCart}
                disabled={!inStock}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full px-6 py-3.5 text-sm font-extrabold uppercase tracking-[0.06em] transition-transform [@media(hover:hover)]:hover:scale-[1.02] disabled:opacity-45"
                style={{
                  backgroundColor: theme.chipBg,
                  color: theme.text,
                  border: `2px solid ${theme.chipBorder}`,
                }}
              >
                <Plus className="h-4 w-4 shrink-0" />
                {inStock ? 'Add to Bag' : 'Sold Out'}
              </button>
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={!inStock}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full px-6 py-3.5 text-sm font-extrabold uppercase tracking-[0.06em] transition-transform [@media(hover:hover)]:hover:scale-[1.02] disabled:opacity-45"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
              >
                Buy Now · {formatInr(selectedVariant.price_paise * quantity)}
                <ArrowRight className="h-4 w-4 shrink-0" />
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
                Product Highlights (Placeholder Claims)
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.benefit_pills.map((pill) => (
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
              <div className="mt-3 flex flex-wrap gap-2">
                {product.ingredients.map((ing) => (
                  <span
                    key={ing}
                    className="rounded-full bg-[#0B0B0F] px-3.5 py-1.5 text-xs font-bold text-white"
                  >
                    {ing}
                  </span>
                ))}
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
                  <p className="font-bold">Pan-India Delivery</p>
                  <p className="text-xs text-white/75">Live AWB checkpoints at /track-order</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#B6F000]" />
                <div>
                  <p className="font-bold">Prepaid Only (Razorpay)</p>
                  <p className="text-xs text-white/75">UPI, Cards &amp; Netbanking. No COD.</p>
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
              <p className="mt-1.5">
                <strong>Marketed &amp; Sold by:</strong> {settings.seller_legal_name}
              </p>
            </div>
          </aside>
        </div>

        {/* Approved Reviews */}
        <section className="mt-16 border-t border-black/10 pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-extrabold text-[#0B0B0F]">
              Approved Reviews
            </h2>
            <span className="text-xs font-semibold text-[#0B0B0F]/60">
              Entries marked Placeholder are layout previews only.
            </span>
          </div>

          {reviews.length === 0 ? (
            <p className="mt-5 text-sm text-[#0B0B0F]/70">No approved reviews yet.</p>
          ) : (
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {reviews.map((review) => (
                <article
                  key={review.id}
                  className="flex flex-col rounded-3xl border-2 border-[#0B0B0F] p-5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex gap-0.5 text-[#0B0B0F]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${i < review.rating ? 'fill-current' : 'opacity-25'}`}
                        />
                      ))}
                    </div>
                    {review.is_placeholder && (
                      <span className="rounded-full bg-[#B6F000] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#0B0B0F]">
                        Placeholder
                      </span>
                    )}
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
          )}
        </section>
      </div>
    </div>
  );
}
