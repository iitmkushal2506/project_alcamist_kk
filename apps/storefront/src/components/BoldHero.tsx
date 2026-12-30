'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ShoppingBag } from 'lucide-react';
import type { CheckoutMode, FestivalOfferRow, ProductWithVariants } from '@alcamist/shared';
import { formatInr } from '@alcamist/shared/money';
import { HERO_ROLL_ON_SWATCHES } from '@/lib/brand-theme';
import { useCartStore } from '@/lib/cart-store';
import { HeroIngredients, type HeroVariantKey } from './HeroIngredients';
import { ProductArtwork } from './ProductArtwork';
import { SaleCountdown } from './SaleCountdown';

/**
 * Zero-dependency, GPU-composited hero (phones, tablets & laptops):
 * - Runs crystal -> roll-on scroll morph on ALL portrait screens (not just lg+)
 * - Measures frame.offsetHeight instead of dynamic innerHeight so mobile address
 *   bar collapse never causes scroll jumps
 * - Respects prefers-reduced-motion (shows clean resting roll-on)
 */
export function BoldHero({
  rollOnProduct,
  freeShippingThresholdPaise,
  liveFestivalOffer,
  checkoutMode = 'prebooking',
}: {
  rollOnProduct: ProductWithVariants | undefined;
  freeShippingThresholdPaise: number;
  liveFestivalOffer?: FestivalOfferRow | null;
  checkoutMode?: CheckoutMode;
}) {
  const isPrebooking = checkoutMode === 'prebooking';
  const addItem = useCartStore((s) => s.addItem);
  const heroRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const crystalRef = useRef<HTMLDivElement>(null);
  const rollOnRef = useRef<HTMLDivElement>(null);

  const [activeKey, setActiveKey] = useState<string>('aloe');
  const activeSwatch =
    HERO_ROLL_ON_SWATCHES.find((s) => s.key === activeKey) ?? HERO_ROLL_ON_SWATCHES[0]!;
  const theme = activeSwatch.theme;

  const activeVariant =
    rollOnProduct?.variants.find((v) => v.sku === activeSwatch.sku) ??
    rollOnProduct?.variants[0];

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const crystal = crystalRef.current;
    const rollOn = rollOnRef.current;
    if (!crystal || !rollOn) return;

    if (prefersReduced) {
      crystal.style.opacity = '0';
      rollOn.style.opacity = '1';
      rollOn.style.transform = 'translate3d(0,0,0) scale(1)';
      return;
    }

    let rafId = 0;
    const updateMorph = () => {
      const hero = heroRef.current;
      const frame = frameRef.current;
      if (!hero || !frame) return;

      const isShortLandscape =
        window.innerHeight <= 500 && window.innerWidth > window.innerHeight;
      if (isShortLandscape) {
        crystal.style.opacity = '0';
        rollOn.style.opacity = '1';
        rollOn.style.transform = 'translate3d(0,0,0) scale(1)';
        return;
      }

      const rect = hero.getBoundingClientRect();
      // Measure against sticky frame height (svh) to ignore mobile URL-bar jitter
      const scrollable = Math.max(hero.offsetHeight - frame.offsetHeight, 120);
      const progress = Math.min(1, Math.max(0, -rect.top / scrollable));

      const cOpacity = Math.max(0, 1 - progress / 0.52);
      const cScale = 1 - progress * 0.26;
      const cRot = -progress * 14;

      const rT = Math.min(1, Math.max(0, (progress - 0.14) / 0.48));
      const rOpacity = rT;
      const rScale = 0.84 + rT * 0.16;
      const rY = (1 - rT) * 22;

      crystal.style.opacity = String(cOpacity);
      crystal.style.transform = `translate3d(0,0,0) scale(${cScale}) rotate(${cRot}deg)`;
      rollOn.style.opacity = String(rOpacity);
      rollOn.style.transform = `translate3d(0,${rY}px,0) scale(${rScale})`;
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateMorph);
    };

    updateMorph();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const handleAdd = () => {
    if (!rollOnProduct || !activeVariant) return;
    addItem({
      variantId: activeVariant.id,
      productId: rollOnProduct.id,
      productSlug: rollOnProduct.slug,
      productName: rollOnProduct.name,
      variantTitle: activeVariant.title,
      category: rollOnProduct.category,
      sku: activeVariant.sku,
      packQuantity: activeVariant.pack_quantity,
      mrpPaise: activeVariant.mrp_paise,
      pricePaise: activeVariant.price_paise,
      maxStock: activeVariant.stock_qty,
    });
  };

  return (
    <section
      ref={heroRef}
      className="hero-scroll-shell relative w-full overflow-x-clip transition-colors duration-300"
      style={{ background: theme.gradient, color: theme.text }}
    >
      <div
        ref={frameRef}
        className="hero-sticky-frame mx-auto grid max-w-7xl items-center gap-4 px-4 py-5 sm:gap-6 sm:px-6 sm:py-8 lg:grid-cols-12 lg:py-10"
      >
        {/* Left copy + variant switcher — visible immediately at LCP */}
        <div className="relative z-20 min-w-0 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <p
              className="inline-flex rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] sm:px-3.5 sm:text-[11px]"
              style={{ backgroundColor: theme.chipBg, border: `1px solid ${theme.chipBorder}` }}
            >
              Mineral Alum · Scroll to Morph ↓
            </p>
            {isPrebooking && (
              <p className="inline-flex rounded-full bg-[#B6F000] px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#0B0B0F] shadow-sm sm:text-[11px]">
                Pre-book now · Pay later
              </p>
            )}
          </div>

          {liveFestivalOffer?.is_active && liveFestivalOffer.ends_at && (
            <div className="mt-2.5">
              <Link
                href="/offers"
                className="inline-flex transition-transform active:scale-[0.98] [@media(hover:hover)]:hover:scale-[1.02]"
              >
                <SaleCountdown
                  endsAt={liveFestivalOffer.ends_at}
                  variant="hero"
                  badgeText={`${liveFestivalOffer.festival_name || 'Sale'} ends in`}
                />
              </Link>
            </div>
          )}

          <h1 className="mt-3 break-words font-display text-[2.25rem] font-extrabold leading-[0.98] tracking-[-0.03em] min-[390px]:text-4xl sm:mt-4 sm:text-6xl lg:text-7xl">
            Raw stone.
            <br />
            Bright daily care.
          </h1>

          <p
            className="mt-2.5 max-w-lg text-sm font-medium leading-snug sm:mt-4 sm:text-lg sm:leading-relaxed"
            style={{ color: theme.mutedText }}
          >
            Solid potassium alum (phitkari) roll-on sticks across 12 everyday variants. Scroll to
            morph raw stone into your stick.
          </p>

          <div
            className="mt-4 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:mt-6 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden"
            role="radiogroup"
            aria-label="Select roll-on variant"
          >
            {HERO_ROLL_ON_SWATCHES.map((swatch) => {
              const selected = swatch.key === activeSwatch.key;
              return (
                <button
                  key={swatch.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setActiveKey(swatch.key)}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.05em] transition-transform active:scale-[0.96] sm:gap-1.5 sm:px-3.5 sm:text-xs [@media(hover:hover)]:hover:scale-[1.04]"
                  style={{
                    backgroundColor: selected ? theme.buttonBg : theme.chipBg,
                    color: selected ? theme.buttonText : theme.text,
                    border: `1.5px solid ${selected ? theme.buttonBg : theme.chipBorder}`,
                  }}
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-full border border-black/20"
                    style={{ backgroundColor: swatch.theme.bg }}
                  />
                  {swatch.shortLabel}
                </button>
              );
            })}
          </div>

          {activeVariant && (
            <div className="mt-4 grid grid-cols-1 gap-2 min-[380px]:grid-cols-2 sm:mt-7 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.06em] transition-transform active:scale-[0.97] sm:min-h-[48px] sm:px-6 sm:py-3 sm:text-sm [@media(hover:hover)]:hover:scale-[1.03]"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
              >
                <ShoppingBag className="h-4 w-4 shrink-0" />
                Add to Cart · {formatInr(activeVariant.price_paise)}
              </button>
              <a
                href="#shop"
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.06em] transition-transform active:scale-[0.97] sm:min-h-[48px] sm:px-6 sm:py-3 sm:text-sm [@media(hover:hover)]:hover:scale-[1.03]"
                style={{
                  backgroundColor: theme.chipBg,
                  color: theme.text,
                  border: `1.5px solid ${theme.chipBorder}`,
                }}
              >
                Explore All <ArrowDown className="h-4 w-4 shrink-0" />
              </a>
            </div>
          )}

          <p className="mt-2.5 text-[11px] font-semibold sm:mt-4 sm:text-xs" style={{ color: theme.mutedText }}>
            {isPrebooking ? (
              <>
                <strong className="rounded bg-[#B6F000] px-1.5 py-0.5 text-[#0B0B0F]">
                  ₹0 due today
                </strong>{' '}
                Pre-book now &amp; pay later — we&apos;ll call/WhatsApp to confirm · Free delivery
                above {formatInr(freeShippingThresholdPaise)}
              </>
            ) : (
              <>Free delivery above {formatInr(freeShippingThresholdPaise)} · No COD</>
            )}
          </p>
        </div>

        {/* Right product hero stage — real crystal photo morphs into real roll-on photo */}
        <div className="relative z-10 flex items-center justify-center lg:col-span-6">
          <div className="relative aspect-square w-full max-w-[205px] min-[390px]:max-w-[235px] sm:max-w-[310px] lg:max-w-[400px]">
            <HeroIngredients variantKey={activeSwatch.key as HeroVariantKey} layer="back" />

            <div
              ref={crystalRef}
              className="absolute inset-0 z-10 flex items-center justify-center p-2"
              style={{ opacity: 1, willChange: 'transform, opacity' }}
            >
              <div className="alcamist-float relative h-full w-full">
                <Image
                  src="/images/ingredients/crystal.webp"
                  alt="Raw potassium alum (phitkari) crystal mineral stones"
                  fill
                  priority
                  sizes="(max-width: 640px) 72vw, 380px"
                  className="object-contain drop-shadow-[0_22px_28px_rgba(11,11,15,0.34)]"
                />
              </div>
            </div>

            <div
              ref={rollOnRef}
              className="absolute inset-0 z-10 flex items-center justify-center"
              style={{ opacity: 0, transform: 'translate3d(0,22px,0) scale(0.84)', willChange: 'transform, opacity' }}
            >
              <div className="alcamist-float-alt h-full w-full">
                <ProductArtwork
                  category="roll-on"
                  variantTitle={activeSwatch.shortLabel}
                  transparentStage
                  priority
                  sizes="(max-width: 640px) 78vw, (max-width: 1024px) 320px, 400px"
                />
              </div>
            </div>

            <HeroIngredients variantKey={activeSwatch.key as HeroVariantKey} layer="front" />
          </div>
        </div>
      </div>
    </section>
  );
}
