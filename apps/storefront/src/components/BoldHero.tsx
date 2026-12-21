'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Plus } from 'lucide-react';
import { formatInr, type ProductWithVariants } from '@alcamist/shared';
import { HERO_ROLL_ON_SWATCHES } from '@/lib/brand-theme';
import { useCartStore } from '@/lib/cart-store';
import { HeroIngredients, type HeroVariantKey } from './HeroIngredients';
import { ProductArtwork, RawCrystalCutout } from './ProductArtwork';

export function BoldHero({
  rollOnProduct,
  freeShippingThresholdPaise,
}: {
  rollOnProduct: ProductWithVariants | undefined;
  freeShippingThresholdPaise: number;
}) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const reducedMotion = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);

  const [activeKey, setActiveKey] = useState<string>('aloe');
  const activeSwatch =
    HERO_ROLL_ON_SWATCHES.find((s) => s.key === activeKey) ?? HERO_ROLL_ON_SWATCHES[0]!;
  const theme = activeSwatch.theme;

  const activeVariant =
    rollOnProduct?.variants.find((v) => v.sku === activeSwatch.sku) ??
    rollOnProduct?.variants[0];

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end end'],
  });

  // Transform and opacity ONLY
  const crystalOpacity = useTransform(scrollYProgress, [0, 0.36, 0.62], [1, 0.85, 0]);
  const crystalScale = useTransform(scrollYProgress, [0, 0.58], [1, 0.72]);
  const crystalRotate = useTransform(scrollYProgress, [0, 0.58], [0, -14]);

  const rollOnOpacity = useTransform(scrollYProgress, [0.22, 0.58, 1], [0, 1, 1]);
  const rollOnScale = useTransform(scrollYProgress, [0.22, 0.7], [0.82, 1]);
  const rollOnY = useTransform(scrollYProgress, [0.22, 0.7], [28, 0]);

  const handleAdd = (buyNow = false) => {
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
    if (buyNow) router.push('/checkout');
  };

  return (
    <section
      ref={heroRef}
      className={reducedMotion ? 'relative w-full' : 'hero-scroll-shell relative w-full'}
      style={{ background: theme.gradient, color: theme.text }}
    >
      <div
        className={
          reducedMotion
            ? 'mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12'
            : 'hero-sticky-frame mx-auto grid max-w-7xl items-center gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:py-10'
        }
      >
        {/* Left copy + variant switcher */}
        <div className="relative z-20 min-w-0 lg:col-span-6">
          <p
            className="inline-flex rounded-full px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em]"
            style={{ backgroundColor: theme.chipBg, border: `1px solid ${theme.chipBorder}` }}
          >
            Mineral Alum · Scroll to Morph ↓
          </p>

          <h1 className="mt-4 break-words font-display text-4xl font-extrabold leading-[0.98] tracking-[-0.03em] sm:text-6xl lg:text-7xl">
            Raw stone.
            <br />
            Bright daily care.
          </h1>

          <p className="mt-3 max-w-lg text-sm font-medium leading-relaxed sm:mt-4 sm:text-lg" style={{ color: theme.mutedText }}>
            Crystal Roll-On Sticks in four bold botanical variants. Pick your colour field and watch
            phitkari turn into your stick as you scroll.
          </p>

          {/* Variant colour selector pills (min 44px touch target) */}
          <div className="mt-5 flex flex-wrap gap-2 sm:mt-6" role="radiogroup" aria-label="Select roll-on variant">
            {HERO_ROLL_ON_SWATCHES.map((swatch) => {
              const selected = swatch.key === activeSwatch.key;
              return (
                <button
                  key={swatch.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setActiveKey(swatch.key)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold uppercase tracking-[0.08em] transition-transform [@media(hover:hover)]:hover:scale-[1.04]"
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

          {/* Primary CTAs */}
          {activeVariant && (
            <div className="mt-6 flex flex-col gap-2.5 min-[400px]:flex-row min-[400px]:flex-wrap min-[400px]:items-center sm:mt-7 sm:gap-3">
              <button
                type="button"
                onClick={() => handleAdd(true)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold uppercase tracking-[0.06em] transition-transform [@media(hover:hover)]:hover:scale-[1.03] active:scale-[0.98]"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
              >
                Buy Now · {formatInr(activeVariant.price_paise)}
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => handleAdd(false)}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full px-6 py-3 text-sm font-extrabold uppercase tracking-[0.06em] transition-transform [@media(hover:hover)]:hover:scale-[1.03]"
                style={{
                  backgroundColor: theme.chipBg,
                  color: theme.text,
                  border: `1.5px solid ${theme.chipBorder}`,
                }}
              >
                <Plus className="h-4 w-4 shrink-0" /> Quick Add
              </button>
            </div>
          )}

          <p className="mt-4 text-xs font-semibold" style={{ color: theme.mutedText }}>
            Free prepaid shipping above {formatInr(freeShippingThresholdPaise)} · No COD
          </p>
        </div>

        {/* Right product hero stage: Crystal -> Roll-on framed by layered ingredient visuals */}
        <div className="relative z-10 flex items-center justify-center lg:col-span-6">
          <div className="relative aspect-[4/5] w-full max-w-[240px] sm:max-w-[320px] lg:max-w-[420px]">
            {/* Big ambient glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-full blur-3xl"
              style={{ background: `radial-gradient(circle, ${theme.glow} 0%, transparent 68%)` }}
            />

            {/* Back ingredient layer (behind crystal & roll-on) */}
            <HeroIngredients variantKey={activeSwatch.key as HeroVariantKey} layer="back" />

            {reducedMotion ? (
              <div className="relative z-10 h-full w-full">
                <ProductArtwork
                  category="roll-on"
                  variantTitle={activeSwatch.shortLabel}
                  transparentStage
                />
              </div>
            ) : (
              <>
                <motion.div
                  style={{ opacity: crystalOpacity, scale: crystalScale, rotate: crystalRotate }}
                  className="absolute inset-0 z-10 flex items-center justify-center"
                >
                  <motion.div
                    animate={{ y: [0, -10, 0] }}
                    transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                    className="h-full w-full"
                  >
                    <RawCrystalCutout className="h-full w-full" />
                  </motion.div>
                </motion.div>

                <motion.div
                  style={{ opacity: rollOnOpacity, scale: rollOnScale, y: rollOnY }}
                  className="absolute inset-0 z-10 flex items-center justify-center"
                >
                  <motion.div
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="h-full w-full"
                  >
                    <ProductArtwork
                      category="roll-on"
                      variantTitle={activeSwatch.shortLabel}
                      transparentStage
                    />
                  </motion.div>
                </motion.div>
              </>
            )}

            {/* Front ingredient layer (outer edges only — never covers product label) */}
            <HeroIngredients variantKey={activeSwatch.key as HeroVariantKey} layer="front" />
          </div>
        </div>
      </div>
    </section>
  );
}
