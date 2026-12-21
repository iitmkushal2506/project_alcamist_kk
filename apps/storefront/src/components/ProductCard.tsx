'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, Plus } from 'lucide-react';
import {
  CLAIM_VERIFICATION_LABEL,
  computeDiscountPercent,
  formatInr,
  type ProductWithVariants,
} from '@alcamist/shared';
import { getVividTheme } from '@/lib/brand-theme';
import { useCartStore } from '@/lib/cart-store';
import { ProductArtwork } from './ProductArtwork';

export function ProductCard({
  product,
  index,
}: {
  product: ProductWithVariants;
  index: number;
}) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const defaultVariant =
    product.variants.find((v) => v.is_default) ?? product.variants[0];

  if (!defaultVariant) return null;

  const theme = getVividTheme(product.category, defaultVariant.title);
  const discountPct = computeDiscountPercent(defaultVariant.mrp_paise, defaultVariant.price_paise);
  const firstPill = product.benefit_pills[0];

  const handleAdd = (e: React.MouseEvent<HTMLButtonElement>, buyNow = false) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      variantId: defaultVariant.id,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantTitle: defaultVariant.title,
      category: product.category,
      sku: defaultVariant.sku,
      packQuantity: defaultVariant.pack_quantity,
      mrpPaise: defaultVariant.mrp_paise,
      pricePaise: defaultVariant.price_paise,
      maxStock: defaultVariant.stock_qty,
    });
    if (buyNow) router.push('/checkout');
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.08, 0.24) }}
      className="group flex min-w-0 flex-col overflow-hidden rounded-[2rem] shadow-lg transition-transform duration-300 [@media(hover:hover)]:hover:-translate-y-2 [@media(hover:hover)]:hover:rotate-[0.6deg]"
      style={{ background: theme.gradient, color: theme.text }}
    >
      <Link href={`/products/${product.slug}`} className="relative block px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="pointer-events-none absolute left-4 top-4 z-20 flex flex-wrap gap-1.5 sm:left-5 sm:top-5">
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

        <div className="transition-transform duration-500 ease-out [@media(hover:hover)]:group-hover:-translate-y-1.5 [@media(hover:hover)]:group-hover:scale-[1.04]">
          <ProductArtwork
            category={product.category}
            variantTitle={defaultVariant.title}
            transparentStage
          />
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4 pt-2 sm:p-6 sm:pt-2">
        <div className="flex flex-wrap gap-1.5">
          {product.ingredients.slice(0, 1).map((ing) => (
            <span
              key={ing}
              className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em]"
              style={{ backgroundColor: theme.chipBg, border: `1px solid ${theme.chipBorder}` }}
            >
              {ing}
            </span>
          ))}
          {firstPill && (
            <span
              className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
              style={{ backgroundColor: theme.chipBg, border: `1px solid ${theme.chipBorder}` }}
            >
              {firstPill.label}
              {firstPill.status === 'needs_verification' ? ` · ${CLAIM_VERIFICATION_LABEL}` : ''}
            </span>
          )}
        </div>

        <Link href={`/products/${product.slug}`} className="mt-3 block">
          <h3 className="font-display text-3xl font-extrabold leading-tight tracking-[-0.02em]">
            {product.name}
          </h3>
        </Link>
        <p className="mt-1.5 text-sm font-medium" style={{ color: theme.mutedText }}>
          {product.subtitle}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {product.variants.map((variant) => (
            <span
              key={variant.id}
              className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              style={{ backgroundColor: theme.chipBg }}
            >
              {variant.title}
            </span>
          ))}
        </div>

        <div className="mt-auto pt-6">
          <div className="flex items-baseline gap-2.5">
            <span className="text-2xl font-extrabold">{formatInr(defaultVariant.price_paise)}</span>
            {defaultVariant.mrp_paise > defaultVariant.price_paise && (
              <span className="text-sm font-semibold line-through opacity-75">
                MRP {formatInr(defaultVariant.mrp_paise)}
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:gap-2.5">
            <button
              type="button"
              onClick={(e) => handleAdd(e, false)}
              disabled={defaultVariant.stock_qty <= 0}
              className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-full px-3 py-2.5 text-xs font-extrabold uppercase tracking-[0.06em] transition-transform [@media(hover:hover)]:hover:scale-[1.03] disabled:opacity-45"
              style={{
                backgroundColor: theme.chipBg,
                color: theme.text,
                border: `1.5px solid ${theme.chipBorder}`,
              }}
            >
              <Plus className="h-3.5 w-3.5 shrink-0" /> Quick Add
            </button>
            <button
              type="button"
              onClick={(e) => handleAdd(e, true)}
              disabled={defaultVariant.stock_qty <= 0}
              className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-full px-3 py-2.5 text-xs font-extrabold uppercase tracking-[0.06em] transition-transform [@media(hover:hover)]:hover:scale-[1.03] disabled:opacity-45"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
            >
              Buy Now <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
