'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { Check, Gift, ShoppingBag, Sparkles } from 'lucide-react';
import type { CheckoutMode, ComboOfferRow, FestivalOfferRow, ProductWithVariants } from '@alcamist/shared';
import { formatInr } from '@alcamist/shared/money';
import {
  computeComboPricingBreakdown,
  describeComboSlots,
  getFestivalTheme,
  isVariantAllowedForSlot,
} from '@alcamist/shared/offers';
import { useCartStore } from '@/lib/cart-store';
import { getComboPosterPhoto, getProductFrameBg, getProductPhotoPath } from '@/lib/product-photos';
import { SaleCountdown } from './SaleCountdown';

interface VariantOption {
  variantId: string;
  productName: string;
  variantTitle: string;
  category: string;
  sku: string;
  packQuantity: number;
  mrpPaise: number;
  pricePaise: number;
  stockQty: number;
  photoSrc: string;
  frameBg: string;
}

function getVariantOptionsForProductList(products: ProductWithVariants[]): VariantOption[] {
  const options: VariantOption[] = [];
  for (const product of products) {
    if (!product.is_active) continue;
    for (const v of product.variants) {
      if (!v.is_active) continue;
      const photoSrc =
        getProductPhotoPath(product.category, v.title) ?? '/images/products/roll-on-crystal.webp';
      options.push({
        variantId: v.id,
        productName: product.name,
        variantTitle: v.title,
        category: product.category,
        sku: v.sku,
        packQuantity: v.pack_quantity,
        mrpPaise: Number(v.mrp_paise),
        pricePaise: Number(v.price_paise),
        stockQty: Number(v.stock_qty),
        photoSrc,
        frameBg: getProductFrameBg(photoSrc),
      });
    }
  }
  return options;
}

function ComboBuilderCard({
  combo,
  allOptions,
  accentColor,
  isPrebooking,
}: {
  combo: ComboOfferRow;
  allOptions: VariantOption[];
  accentColor: string;
  isPrebooking: boolean;
}) {
  const addCombo = useCartStore((s) => s.addCombo);

  const slotOptions = useMemo(
    () =>
      combo.slots.map((slot) =>
        allOptions.filter((opt) =>
          isVariantAllowedForSlot(
            { category: opt.category, pack_quantity: opt.packQuantity, is_active: true },
            slot,
          ),
        ),
      ),
    [combo.slots, allOptions],
  );

  // Pre-select first available in-stock option (preferring variety for multi-roll-on combos!)
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    const usedCounts = new Map<string, number>();
    return slotOptions.map((opts) => {
      const preferred =
        opts.find((o) => o.stockQty > (usedCounts.get(o.variantId) ?? 0) && !usedCounts.has(o.variantId)) ??
        opts.find((o) => o.stockQty > (usedCounts.get(o.variantId) ?? 0)) ??
        opts[0];
      if (!preferred) return '';
      usedCounts.set(preferred.variantId, (usedCounts.get(preferred.variantId) ?? 0) + 1);
      return preferred.variantId;
    });
  });

  const [addedFlash, setAddedFlash] = useState(false);

  const optionById = useMemo(() => new Map(allOptions.map((o) => [o.variantId, o])), [allOptions]);

  const chosenOptions = selectedIds.map((id) => optionById.get(id) ?? null);
  const allSlotsSelected = chosenOptions.every(Boolean);

  // Aggregate demand across slots so picking the last unit twice is prevented cleanly
  const demandByVariant = useMemo(() => {
    const m = new Map<string, number>();
    for (const id of selectedIds) {
      if (id) m.set(id, (m.get(id) ?? 0) + 1);
    }
    return m;
  }, [selectedIds]);

  const stockOk = Array.from(demandByVariant.entries()).every(([variantId, needed]) => {
    const opt = optionById.get(variantId);
    return opt ? opt.stockQty >= needed : false;
  });

  const comboPricing = computeComboPricingBreakdown(
    chosenOptions.map((opt) => ({
      pricePaise: opt?.pricePaise ?? 0,
      mrpPaise: opt?.mrpPaise ?? 0,
    })),
    Number(combo.combo_price_paise),
  );
  const comboPoster = getComboPosterPhoto(
    `${combo.slug} ${combo.title}`,
    combo.slots.map((s) => s.category),
  );

  const handleSelect = (slotIdx: number, variantId: string) => {
    setSelectedIds((prev) => prev.map((id, i) => (i === slotIdx ? variantId : id)));
  };

  const handleAddCombo = () => {
    if (!allSlotsSelected || !stockOk) return;
    addCombo({
      comboId: combo.id,
      comboTitle: combo.title,
      comboPricePaise: Number(combo.combo_price_paise),
      selections: combo.slots.map((slot, idx) => {
        const opt = optionById.get(selectedIds[idx]!)!;
        return {
          slotId: slot.id,
          slotLabel: slot.label,
          variantId: opt.variantId,
          productName: opt.productName,
          variantTitle: opt.variantTitle,
          category: opt.category,
          sku: opt.sku,
          mrpPaise: opt.mrpPaise,
          pricePaise: opt.pricePaise,
        };
      }),
    });
    setAddedFlash(true);
    window.setTimeout(() => setAddedFlash(false), 1800);
  };

  return (
    <article
      id={combo.slug}
      className="scroll-mt-24 overflow-hidden rounded-[2rem] border-2 border-[#0B0B0F] bg-white shadow-sm"
    >
      {/* Combo header */}
      <div
        className="flex flex-col gap-4 border-b border-black/10 p-4 sm:p-6 md:flex-row md:items-center md:justify-between md:gap-6 md:p-7"
        style={{ backgroundColor: '#F8F9FA' }}
      >
        <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center sm:gap-5">
          {comboPoster && (
            <div className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-2xl border border-black/10 bg-[#ECE5D8] shadow-sm sm:w-24 md:w-28">
              <Image
                src={comboPoster.src}
                alt={comboPoster.alt}
                fill
                sizes="(max-width: 640px) 80px, (max-width: 768px) 96px, 112px"
                className="object-cover object-center"
              />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {combo.badge_text && (
                <span
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-white sm:px-3 sm:text-[11px] sm:tracking-[0.12em]"
                  style={{ backgroundColor: accentColor }}
                >
                  <Sparkles className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                  {combo.badge_text}
                </span>
              )}
              <span className="inline-flex rounded-xl bg-black/5 px-2.5 py-1 text-[11px] font-bold leading-snug text-[#0B0B0F]/75 sm:rounded-full sm:px-3">
                {describeComboSlots(combo.slots)}
              </span>
            </div>
            <h2 className="mt-2.5 break-words font-display text-2xl font-extrabold leading-tight tracking-[-0.03em] text-[#0B0B0F] sm:mt-3 sm:text-3xl md:text-4xl">
              {combo.title}
            </h2>
            {combo.subtitle && (
              <p className="mt-1 text-xs font-medium leading-relaxed text-[#0B0B0F]/70 sm:mt-1.5 sm:text-sm md:text-base">
                {combo.subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-baseline justify-between gap-2 border-t border-black/10 pt-3 md:flex-col md:items-end md:justify-center md:gap-1 md:border-t-0 md:pt-0 md:text-right">
          <p className="font-display text-3xl font-extrabold tracking-[-0.03em] text-[#0B0B0F] sm:text-4xl md:text-5xl">
            {formatInr(comboPricing.comboPricePaise)}
          </p>
          {comboPricing.savingsPaise > 0 && (
            <div className="space-y-0.5 text-right">
              <p className="text-xs font-bold text-[#0B0B0F]/60">
                <span className="line-through">{formatInr(comboPricing.compareAtPaise)}</span>{' '}
                <span className="ml-1 inline-flex rounded-full bg-[#B6F000] px-2 py-0.5 text-[#0B0B0F]">
                  Save {formatInr(comboPricing.savingsPaise)}
                </span>
              </p>
              {comboPricing.savingsBase === 'regular' &&
                comboPricing.mrpTotalPaise > comboPricing.regularTotalPaise && (
                  <p className="text-[11px] font-medium text-[#0B0B0F]/50">
                    MRP {formatInr(comboPricing.mrpTotalPaise)} · Save{' '}
                    {formatInr(comboPricing.savingsFromMrpPaise)} off MRP
                  </p>
                )}
            </div>
          )}
        </div>
      </div>

      {/* Slot pickers */}
      <div className="space-y-6 p-5 sm:p-7">
        {combo.slots.map((slot, slotIdx) => {
          const opts = slotOptions[slotIdx] ?? [];
          const selectedId = selectedIds[slotIdx];
          const chosen = selectedId ? optionById.get(selectedId) : null;

          return (
            <div key={`${combo.id}-${slot.id}-${slotIdx}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#0B0B0F]">
                  {slotIdx + 1}. {slot.label}
                </p>
                {chosen && (
                  <span className="rounded-full bg-[#0B0B0F] px-3 py-1 text-[11px] font-bold text-white">
                    Picked: {chosen.variantTitle}
                  </span>
                )}
              </div>

              {opts.length === 0 ? (
                <p className="mt-2 rounded-2xl bg-black/5 px-4 py-3 text-xs font-medium text-black/60">
                  No active products available for this slot right now.
                </p>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                  {opts.map((opt) => {
                    const isSelected = opt.variantId === selectedId;
                    const usedElsewhere =
                      (demandByVariant.get(opt.variantId) ?? 0) - (isSelected ? 1 : 0);
                    const disabled = opt.stockQty <= usedElsewhere;

                    return (
                      <button
                        key={`${slot.id}-${opt.variantId}`}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleSelect(slotIdx, opt.variantId)}
                        aria-pressed={isSelected}
                        className={`group relative flex min-h-[44px] flex-col overflow-hidden rounded-2xl border-2 text-left transition-transform active:scale-[0.97] ${
                          isSelected
                            ? 'border-[#0B0B0F] bg-[#0B0B0F] text-white shadow-md'
                            : disabled
                              ? 'cursor-not-allowed border-black/10 bg-black/5 text-black/40 opacity-60'
                              : 'border-black/10 bg-white text-[#0B0B0F] hover:border-[#0B0B0F]/50'
                        }`}
                      >
                        <div
                          className="relative aspect-[4/3] w-full overflow-hidden"
                          style={{ backgroundColor: opt.frameBg }}
                        >
                          <Image
                            src={opt.photoSrc}
                            alt={`${opt.productName} — ${opt.variantTitle}`}
                            fill
                            sizes="(max-width: 640px) 45vw, 180px"
                            className="object-contain p-1 transition-transform duration-300 [@media(hover:hover)]:group-hover:scale-[1.04]"
                          />
                          {isSelected && (
                            <span className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#B6F000] text-[#0B0B0F] shadow">
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <div className="px-2.5 py-2">
                          <p className="line-clamp-2 text-[11px] font-extrabold leading-tight">
                            {opt.variantTitle}
                          </p>
                          {disabled && (
                            <p className="mt-0.5 text-[10px] font-bold uppercase text-[#FF4D5A]">
                              Out of stock
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Summary & Add Combo button */}
        <div className="flex flex-col gap-3 rounded-2xl bg-[#F4F5F7] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0 text-xs sm:text-sm">
            <p className="font-extrabold text-[#0B0B0F]">Your custom combo:</p>
            <p className="mt-0.5 truncate font-medium text-[#0B0B0F]/75">
              {chosenOptions.map((o) => o?.variantTitle ?? 'Not selected').join(' · ')}
            </p>
            {isPrebooking && (
              <p className="mt-1 inline-flex rounded-full bg-[#B6F000] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0B0B0F]">
                Pre-book now · Pay later (₹0 due today)
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={!allSlotsSelected || !stockOk}
            onClick={handleAddCombo}
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#0B0B0F] px-6 py-3 text-sm font-extrabold uppercase tracking-[0.06em] text-white transition-transform hover:scale-[1.02] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {addedFlash ? (
              <>
                <Check className="h-4 w-4 text-[#B6F000]" />
                Added to Bag
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                Add Combo · {formatInr(Number(combo.combo_price_paise))}
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

export function FestivalOffersClient({
  offer,
  combos,
  products,
  freeShippingThresholdPaise,
  checkoutMode = 'prebooking',
}: {
  offer: FestivalOfferRow;
  combos: ComboOfferRow[];
  products: ProductWithVariants[];
  freeShippingThresholdPaise: number;
  checkoutMode?: CheckoutMode;
}) {
  const isPrebooking = checkoutMode === 'prebooking';
  const theme = getFestivalTheme(offer.theme_key);
  const allOptions = useMemo(() => getVariantOptionsForProductList(products), [products]);
  const endDateLabel = offer.ends_at
    ? new Date(offer.ends_at).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;

  return (
    <div>
      {/* Dynamic festival hero banner */}
      <section
        className="relative overflow-x-clip py-12 sm:py-16 lg:py-20"
        style={{ background: theme.gradient, color: theme.text }}
      >
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              {offer.badge_text && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em]"
                  style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
                >
                  <Gift className="h-3.5 w-3.5" />
                  {offer.badge_text}
                </span>
              )}
              {isPrebooking && (
                <span className="inline-flex rounded-full bg-[#B6F000] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0B0B0F]">
                  Pre-book now · Pay later · ₹0 due today
                </span>
              )}
              {endDateLabel && (
                <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold">
                  Ends {endDateLabel}
                </span>
              )}
            </div>

            <h1 className="mt-4 font-display text-4xl font-extrabold leading-[0.98] tracking-[-0.03em] sm:text-6xl lg:text-7xl">
              {offer.headline}
            </h1>

            {offer.subheadline && (
              <p
                className="mt-4 max-w-2xl text-base font-medium leading-relaxed sm:text-lg"
                style={{ color: theme.mutedText }}
              >
                {offer.subheadline}
              </p>
            )}

            <SaleCountdown endsAt={offer.ends_at} variant="banner" />

            <div className="mt-6 flex flex-wrap gap-2.5">
              {combos.map((c) => (
                <a
                  key={c.id}
                  href={`#${c.slug}`}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.08em] transition-transform hover:scale-[1.03]"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
                >
                  {c.title} · {formatInr(Number(c.combo_price_paise))}
                </a>
              ))}
            </div>

            <p className="mt-4 text-xs font-semibold" style={{ color: theme.mutedText }}>
              {isPrebooking ? (
                <>
                  Pre-book now &amp; pay later — no payment is taken today. We&apos;ll contact you
                  to confirm · Free delivery above {formatInr(freeShippingThresholdPaise)}
                </>
              ) : (
                <>Free delivery above {formatInr(freeShippingThresholdPaise)} · Prepaid only (no COD)</>
              )}
            </p>
          </div>

          {combos.some((c) =>
            Boolean(
              getComboPosterPhoto(
                `${c.slug} ${c.title}`,
                c.slots.map((s) => s.category),
              ),
            ),
          ) && (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-5">
              {combos.slice(0, 2).map((c, idx) => {
                const poster = getComboPosterPhoto(
                  `${c.slug} ${c.title}`,
                  c.slots.map((s) => s.category),
                );
                if (!poster) return null;
                return (
                  <a
                    key={c.id}
                    href={`#${c.slug}`}
                    className="group overflow-hidden rounded-3xl border-2 border-white/25 bg-[#ECE5D8] shadow-xl transition-transform duration-300 hover:-translate-y-1"
                  >
                    <div className="relative aspect-[3/4] w-full overflow-hidden">
                      <Image
                        src={poster.src}
                        alt={poster.alt}
                        fill
                        priority={idx === 0}
                        sizes="(max-width: 640px) 44vw, (max-width: 1024px) 220px, 240px"
                        className="object-cover object-center transition-transform duration-500 [@media(hover:hover)]:group-hover:scale-[1.03]"
                      />
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Interactive combo builders */}
      <section className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 sm:py-14">
        {combos.map((combo) => (
          <ComboBuilderCard
            key={combo.id}
            combo={combo}
            allOptions={allOptions}
            accentColor={theme.cardAccent}
            isPrebooking={isPrebooking}
          />
        ))}
      </section>
    </div>
  );
}
