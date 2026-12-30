'use client';

import Image from 'next/image';
import Link from 'next/link';
import { MapPin, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CheckoutMode } from '@alcamist/shared';
import { UNSERVED_PIN_MESSAGE } from '@alcamist/shared/constants';
import { calculateOrderTotals, formatInr } from '@alcamist/shared/money';
import { computeComboPricingBreakdown } from '@alcamist/shared/offers';
import { useCartStore } from '@/lib/cart-store';
import { getComboPosterPhoto } from '@/lib/product-photos';
import { useHydrated } from '@/lib/use-hydrated';
import { ProductArtwork } from './ProductArtwork';

interface CartDrawerProps {
  freeShippingThresholdPaise: number;
  flatShippingFeePaise: number;
  checkoutMode?: CheckoutMode;
}

export function CartDrawer({
  freeShippingThresholdPaise,
  flatShippingFeePaise,
  checkoutMode = 'prebooking',
}: CartDrawerProps) {
  const isPrebooking = checkoutMode === 'prebooking';
  const hydrated = useHydrated();
  const {
    items,
    combos,
    isOpen,
    closeCart,
    setItemQuantity,
    setComboQuantity,
    removeItem,
    removeCombo,
  } = useCartStore();
  const [pinInput, setPinInput] = useState('');
  const [pinChecking, setPinChecking] = useState(false);
  const [pinResult, setPinResult] = useState<{ ok: boolean; message: string } | null>(null);

  const checkPin = async () => {
    const cleaned = pinInput.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setPinResult({ ok: false, message: 'Enter a valid 6-digit PIN code' });
      return;
    }
    setPinChecking(true);
    setPinResult(null);
    try {
      const res = await fetch('/api/pincode/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pincode: cleaned }),
      });
      const data = (await res.json()) as { serviceable?: boolean; message?: string };
      setPinResult({
        ok: Boolean(data.serviceable),
        message: data.serviceable ? 'Delivery available' : (data.message ?? UNSERVED_PIN_MESSAGE),
      });
    } catch {
      setPinResult({ ok: false, message: 'Could not check PIN code right now.' });
    } finally {
      setPinChecking(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  const pricingLineItems = [
    ...items.map((i) => ({
      variantId: i.variantId,
      unitPricePaise: i.pricePaise,
      mrpPaise: i.mrpPaise,
      quantity: i.quantity,
    })),
    ...combos.map((c) => ({
      variantId: c.key,
      unitPricePaise: c.comboPricePaise,
      mrpPaise: c.selections.reduce((sum, s) => sum + s.mrpPaise, 0),
      quantity: c.quantity,
    })),
  ];

  const hasAnyItem = items.length > 0 || combos.length > 0;
  const totalBadgeCount = hydrated
    ? items.reduce((s, i) => s + i.quantity, 0) + combos.reduce((s, c) => s + c.quantity, 0)
    : 0;

  const totals = hydrated
    ? calculateOrderTotals({
        items: pricingLineItems,
        shipping: { freeShippingThresholdPaise, flatShippingFeePaise },
      })
    : null;

  const freeShippingProgress = totals
    ? Math.min(100, Math.round((totals.subtotalPaise / Math.max(freeShippingThresholdPaise, 1)) * 100))
    : 0;

  const hasSingleBar = hydrated && items.some((i) => i.sku === 'ALC-BAR-SGL-100');
  const hasSingleSpray = hydrated && items.some((i) => i.sku === 'ALC-SP-SGL-100');

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div
        onClick={closeCart}
        className="alcamist-backdrop-in fixed inset-0 bg-[#0B0B0F]/60 backdrop-blur-[2px]"
      />

      <aside className="alcamist-drawer-in relative z-10 flex h-[100dvh] max-h-[100dvh] w-full max-w-md flex-col bg-white text-[#0B0B0F] shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-black/10 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5" />
            <h2 className="font-display text-xl font-extrabold">Your Bag</h2>
            {hydrated && hasAnyItem && (
              <span className="rounded-full bg-[#B6F000] px-2 py-0.5 text-[11px] font-extrabold text-[#0B0B0F]">
                {totalBadgeCount}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5"
            aria-label="Close bag"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {hydrated && totals && hasAnyItem && (
          <div className="bg-[#0B0B0F] px-5 py-3 text-white">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Truck className="h-4 w-4 shrink-0 text-[#B6F000]" />
              {totals.qualifiesForFreeShipping ? (
                <span>Free delivery unlocked.</span>
              ) : (
                <span>
                  Add <strong className="text-[#B6F000]">{formatInr(totals.amountToFreeShippingPaise)}</strong> more for free delivery.
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                style={{ transform: `scaleX(${freeShippingProgress / 100})` }}
                className="h-full w-full origin-left bg-[#B6F000] transition-transform duration-300"
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {!hydrated || !hasAnyItem ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-[#0B0B0F]/35" />
              <p className="mt-4 font-display text-2xl font-extrabold">Bag is empty</p>
              <p className="mt-1 text-sm text-[#0B0B0F]/65">
                Pick a colour-blocked roll-on, bar pack, or spray deo pack.
              </p>
              <button
                type="button"
                onClick={closeCart}
                className="mt-6 min-h-[44px] rounded-full bg-[#0B0B0F] px-6 py-3 text-xs font-extrabold uppercase tracking-[0.1em] text-white"
              >
                Shop Collection
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {combos.map((combo) => {
                const comboPricing = computeComboPricingBreakdown(
                  combo.selections,
                  combo.comboPricePaise,
                );
                const savings = comboPricing.savingsFromRegularPaise;
                const comboPoster = getComboPosterPhoto(
                  combo.comboTitle,
                  combo.selections.map((s) => s.category),
                );
                return (
                  <div
                    key={combo.key}
                    className="rounded-3xl border-2 border-[#0B0B0F] bg-[#F8F9FA] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-3">
                        {comboPoster && (
                          <div className="relative aspect-[3/4] w-12 shrink-0 overflow-hidden rounded-xl border border-black/10 bg-[#ECE5D8]">
                            <Image
                              src={comboPoster.src}
                              alt={comboPoster.alt}
                              fill
                              sizes="48px"
                              className="object-cover object-center"
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <span className="inline-flex rounded-full bg-[#FFD166] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#0B0B0F]">
                            Festival Combo
                          </span>
                          <p className="mt-1 truncate text-sm font-extrabold text-[#0B0B0F]">
                            {combo.comboTitle}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCombo(combo.key)}
                        className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center text-black/45 hover:text-[#FF4D5A]"
                        aria-label={`Remove ${combo.comboTitle}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <ul className="mt-2 space-y-1 text-xs font-medium text-black/70">
                      {combo.selections.map((sel, i) => (
                        <li key={`${combo.key}-${i}`} className="truncate">
                          • {sel.productName}: <strong className="text-[#0B0B0F]">{sel.variantTitle}</strong>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-full border border-black/15 bg-white">
                        <button
                          type="button"
                          onClick={() => setComboQuantity(combo.key, combo.quantity - 1)}
                          className="inline-flex h-11 w-11 items-center justify-center"
                          aria-label="Decrease combo quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-6 text-center text-xs font-extrabold">
                          {combo.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setComboQuantity(combo.key, combo.quantity + 1)}
                          className="inline-flex h-11 w-11 items-center justify-center"
                          aria-label="Increase combo quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-extrabold">
                          {formatInr(combo.comboPricePaise * combo.quantity)}
                        </p>
                        {savings > 0 && (
                          <p className="text-[11px] font-bold text-[#00875A]">
                            Save {formatInr(savings * combo.quantity)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {items.map((item) => (
                <div
                  key={item.variantId}
                  className="flex gap-3.5 rounded-3xl border border-black/10 p-3"
                >
                  <Link
                    href={`/products/${item.productSlug}`}
                    onClick={closeCart}
                    className="w-20 shrink-0 overflow-hidden rounded-2xl"
                  >
                    <ProductArtwork
                      category={item.category}
                      variantTitle={item.variantTitle}
                      className="aspect-square"
                      transparentStage
                      showPackBadge={false}
                      sizes="80px"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${item.productSlug}`}
                          onClick={closeCart}
                          className="truncate text-sm font-extrabold hover:underline"
                        >
                          {item.productName}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.variantId)}
                          className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center text-black/45 hover:text-[#FF4D5A]"
                          aria-label={`Remove ${item.productName} ${item.variantTitle}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-xs font-semibold text-black/60">{item.variantTitle}</p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-full border border-black/15">
                        <button
                          type="button"
                          onClick={() => setItemQuantity(item.variantId, item.quantity - 1)}
                          className="inline-flex h-11 w-11 items-center justify-center"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-6 text-center text-xs font-extrabold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setItemQuantity(item.variantId, item.quantity + 1)}
                          className="inline-flex h-11 w-11 items-center justify-center"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="text-sm font-extrabold">
                          {formatInr(item.pricePaise * item.quantity)}
                        </p>
                        {item.mrpPaise > item.pricePaise && (
                          <p className="text-[11px] text-black/45 line-through">
                            {formatInr(item.mrpPaise * item.quantity)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {(hasSingleBar || hasSingleSpray) && (
                <div className="rounded-2xl bg-[#B6F000] p-3.5 text-xs font-bold leading-relaxed text-[#0B0B0F]">
                  <p>Multi-pack value nudge</p>
                  {hasSingleBar && (
                    <p className="mt-1 font-medium">
                      Upgrade Body Deo Bar to{' '}
                      <Link href="/products/alum-body-deo-bar" onClick={closeCart} className="underline">
                        Pack of 3
                      </Link>{' '}
                      to pay less per bar.
                    </p>
                  )}
                  {hasSingleSpray && (
                    <p className="mt-1 font-medium">
                      Upgrade Alum Spray Deo to{' '}
                      <Link href="/products/alum-spray-deo" onClick={closeCart} className="underline">
                        Pack of 2
                      </Link>{' '}
                      for better daily value.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {hydrated && totals && hasAnyItem && (
          <div className="shrink-0 border-t border-black/10 bg-[#F4F5F7] px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-5">
            <div className="mb-3 rounded-2xl border border-black/10 bg-white p-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[#0B0B0F]/60" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (pinResult) setPinResult(null);
                  }}
                  placeholder="Check PIN code"
                  aria-label="Check delivery PIN code"
                  className="min-h-[40px] w-full bg-transparent text-base font-medium text-[#0B0B0F] placeholder:text-black/45 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void checkPin()}
                  disabled={pinChecking}
                  className="min-h-[40px] shrink-0 rounded-full bg-[#0B0B0F] px-3.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-white disabled:opacity-50"
                >
                  {pinChecking ? '...' : 'Check'}
                </button>
              </div>
              {pinResult && (
                <p
                  role={pinResult.ok ? 'status' : 'alert'}
                  className={`mt-1.5 text-xs font-bold ${
                    pinResult.ok ? 'text-[#00875A]' : 'text-[#FF4D5A]'
                  }`}
                >
                  {pinResult.message}
                </p>
              )}
              <p className="mt-1.5 text-[11px] text-black/55">
                Delivering in Delhi, Gurgaon, Faridabad, Noida, Greater Noida, Ghaziabad &amp;
                Chandigarh.
              </p>
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between font-medium text-black/75">
                <span>Subtotal</span>
                <span>{formatInr(totals.subtotalPaise)}</span>
              </div>
              <div className="flex justify-between font-medium text-black/75">
                <span>Delivery</span>
                <span>
                  {totals.shippingPaise === 0 ? (
                    <span className="font-extrabold text-[#00875A]">Free</span>
                  ) : (
                    formatInr(totals.shippingPaise)
                  )}
                </span>
              </div>
              <div className="flex justify-between border-t border-black/10 pt-2 text-base font-extrabold">
                <span>Total</span>
                <span>{formatInr(totals.totalPaise)}</span>
              </div>
            </div>

            {isPrebooking ? (
              <div className="mt-2.5 rounded-xl border border-[#0B0B0F]/15 bg-[#B6F000] px-3 py-2 text-[11px] font-bold leading-snug text-[#0B0B0F]">
                <p className="uppercase tracking-[0.08em] font-extrabold">
                  Pre-book now · Pay later
                </p>
                <p className="mt-0.5 font-semibold">
                  ₹0 due today. No payment is taken now — we&apos;ll contact you to confirm.
                </p>
              </div>
            ) : (
              <p className="mt-2 text-[11px] font-medium text-black/65">
                Prepaid orders via secure online payment. No COD. Free delivery above{' '}
                {formatInr(freeShippingThresholdPaise)}.
              </p>
            )}

            <Link
              href="/checkout"
              onClick={closeCart}
              className="mt-4 flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#0B0B0F] px-6 py-3.5 text-sm font-extrabold uppercase tracking-[0.08em] text-white transition-transform [@media(hover:hover)]:hover:scale-[1.01]"
            >
              {isPrebooking
                ? `Pre-book now · ${formatInr(totals.totalPaise)}`
                : `Checkout · ${formatInr(totals.totalPaise)}`}
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
