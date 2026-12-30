'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import type { ProductWithVariants } from '@alcamist/shared';
import { CLAIM_VERIFICATION_LABEL } from '@alcamist/shared/constants';
import { computeDiscountPercent, formatInr } from '@alcamist/shared/money';
import { getVividTheme } from '@/lib/brand-theme';
import { useCartStore } from '@/lib/cart-store';
import {
  buildCartItemFromVariant,
  buildProductHref,
  getAdjacentInStockVariantId,
  getCardTags,
  getInitialVariant,
  resolveSelectedVariant,
  selectVariantById,
} from '@/lib/product-card-selection';
import { ProductArtwork } from './ProductArtwork';

/**
 * Small client island inside server-rendered ProductCard.
 * Animates ONLY GPU-composited `opacity` and `transform`, respects reduced motion,
 * supports >= 44px touch targets + full keyboard radiogroup navigation.
 */
export function ProductCardInteractive({
  product,
}: {
  product: ProductWithVariants;
}) {
  const addItem = useCartStore((s) => s.addItem);
  const initialVariant = getInitialVariant(product.variants);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(initialVariant?.id ?? '');
  const [prevGradient, setPrevGradient] = useState<string | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, []);

  const selectedVariant = resolveSelectedVariant(product.variants, selectedVariantId);
  if (!selectedVariant) return null;

  const theme = getVividTheme(product.category, selectedVariant.title);
  const discountPct = computeDiscountPercent(
    selectedVariant.mrp_paise,
    selectedVariant.price_paise,
  );
  const inStock = selectedVariant.stock_qty > 0;
  const tags = getCardTags(product.ingredients, product.benefit_pills);
  const productHref = buildProductHref(product.slug, selectedVariant);
  const isRollOn = product.category === 'roll-on';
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

  const handleSelectVariant = (nextId: string) => {
    const resolvedId = selectVariantById(product.variants, selectedVariant.id, nextId);
    if (resolvedId === selectedVariant.id) return;

    setPrevGradient(theme.gradient);
    setSelectedVariantId(resolvedId);

    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
    }
    fadeTimerRef.current = window.setTimeout(() => {
      setPrevGradient(null);
      fadeTimerRef.current = null;
    }, 340);
  };

  const handleChipKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      handleSelectVariant(getAdjacentInStockVariantId(product.variants, selectedVariant.id, 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      handleSelectVariant(getAdjacentInStockVariantId(product.variants, selectedVariant.id, -1));
    }
  };

  return (
    <article
      className="group relative flex w-full min-w-0 flex-col overflow-hidden rounded-[2rem] shadow-lg transition-transform duration-300 active:scale-[0.985] [@media(hover:hover)]:hover:-translate-y-2 [@media(hover:hover)]:hover:rotate-[0.6deg] motion-reduce:transition-none"
      style={{ background: theme.gradient, color: theme.text }}
    >
      {/* Opacity-only cross-fade layer for previous variant backdrop */}
      {prevGradient && (
        <div
          key={selectedVariant.id}
          aria-hidden="true"
          className="alcamist-backdrop-out pointer-events-none absolute inset-0 z-0"
          style={{ background: prevGradient }}
        />
      )}

      <Link
        href={productHref}
        prefetch
        aria-label={`${product.name} — ${selectedVariant.title}`}
        className="relative z-10 block px-3 pt-3 sm:px-4 sm:pt-4"
      >
        <div className="mb-2 flex min-h-[26px] flex-wrap items-center gap-1.5 px-1">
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
              {discountPct}% Off
            </span>
          )}
        </div>

        <div className="transition-transform duration-500 ease-out [@media(hover:hover)]:group-hover:-translate-y-1 [@media(hover:hover)]:group-hover:scale-[1.02] motion-reduce:transition-none">
          <div key={selectedVariant.id} className="alcamist-pdp-swap">
            <ProductArtwork
              category={product.category}
              variantTitle={selectedVariant.title}
              imageSrc={customImageSrc}
              transparentStage
              sizes="(max-width: 640px) 88vw, (max-width: 1024px) 44vw, 360px"
            />
          </div>
        </div>
      </Link>

      <div className="relative z-10 flex flex-1 flex-col p-4 pt-2 sm:p-6 sm:pt-2">
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag.label}
              className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em]"
              style={{ backgroundColor: theme.chipBg, border: `1px solid ${theme.chipBorder}` }}
            >
              {tag.label}
              {tag.status === 'needs_verification' ? ` · ${CLAIM_VERIFICATION_LABEL}` : ''}
            </span>
          ))}
        </div>

        <Link href={productHref} prefetch className="mt-3 block">
          <h3 className="font-display text-3xl font-extrabold leading-tight tracking-[-0.02em]">
            {product.name}
          </h3>
        </Link>
        <p className="mt-1.5 text-sm font-medium" style={{ color: theme.mutedText }}>
          {product.subtitle}
        </p>

        {/* Selectable variant / pack chips */}
        <div
          className="mt-3 flex flex-wrap gap-2"
          role="radiogroup"
          aria-label={`Select ${selectedVariant.variant_group} for ${product.name}`}
        >
          {product.variants.map((variant) => {
            const isSelected = variant.id === selectedVariant.id;
            const variantInStock = variant.stock_qty > 0;
            const chipTheme = getVividTheme(product.category, variant.title);

            return (
              <button
                key={variant.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-disabled={!variantInStock}
                disabled={!variantInStock}
                aria-label={`${product.name} ${variant.title}${!variantInStock ? ' (Out of stock)' : ''}`}
                onClick={() => handleSelectVariant(variant.id)}
                onKeyDown={handleChipKeyDown}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 active:scale-[0.96] motion-reduce:transition-none ${
                  variantInStock
                    ? 'cursor-pointer [@media(hover:hover)]:hover:scale-[1.04]'
                    : 'cursor-not-allowed line-through opacity-45'
                }`}
                style={{
                  backgroundColor: isSelected ? theme.buttonBg : theme.chipBg,
                  color: isSelected ? theme.buttonText : theme.text,
                  border: `1.5px solid ${isSelected ? theme.buttonBg : theme.chipBorder}`,
                }}
              >
                {(isRollOn || product.category === 'body-bar') && (
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/25"
                    style={{ backgroundColor: chipTheme.bg }}
                  />
                )}
                <span>{variant.title}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-auto pt-6">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-2xl font-extrabold">
              {formatInr(selectedVariant.price_paise)}
            </span>
            {selectedVariant.mrp_paise > selectedVariant.price_paise && (
              <span className="text-sm font-semibold line-through opacity-75">
                MRP {formatInr(selectedVariant.mrp_paise)}
              </span>
            )}
          </div>

          <div className="mt-4">
            <button
              type="button"
              onClick={() => addItem(buildCartItemFromVariant(product, selectedVariant), 1)}
              disabled={!inStock}
              aria-label={`Add ${product.name} ${selectedVariant.title} to cart`}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-extrabold uppercase tracking-[0.08em] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 active:scale-[0.97] [@media(hover:hover)]:hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
            >
              <ShoppingBag className="h-4 w-4 shrink-0" />
              {inStock ? 'Add to Cart' : 'Out of Stock'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
