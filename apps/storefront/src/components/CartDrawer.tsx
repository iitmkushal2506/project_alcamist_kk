'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { useEffect } from 'react';
import { calculateOrderTotals, formatInr } from '@alcamist/shared';
import { useCartStore } from '@/lib/cart-store';
import { useHydrated } from '@/lib/use-hydrated';
import { ProductArtwork } from './ProductArtwork';

interface CartDrawerProps {
  freeShippingThresholdPaise: number;
  flatShippingFeePaise: number;
}

export function CartDrawer({ freeShippingThresholdPaise, flatShippingFeePaise }: CartDrawerProps) {
  const hydrated = useHydrated();
  const { items, isOpen, closeCart, setItemQuantity, removeItem } = useCartStore();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeCart]);

  const totals = hydrated
    ? calculateOrderTotals({
        items: items.map((i) => ({
          variantId: i.variantId,
          unitPricePaise: i.pricePaise,
          mrpPaise: i.mrpPaise,
          quantity: i.quantity,
        })),
        shipping: { freeShippingThresholdPaise, flatShippingFeePaise },
      })
    : null;

  const freeShippingProgress = totals
    ? Math.min(100, Math.round((totals.subtotalPaise / Math.max(freeShippingThresholdPaise, 1)) * 100))
    : 0;

  const hasSingleBar = hydrated && items.some((i) => i.sku === 'ALC-BAR-SGL-100');
  const hasSinglePaste = hydrated && items.some((i) => i.sku === 'ALC-MP-SGL-100');

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping bag"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeCart}
            className="fixed inset-0 bg-[#0B0B0F]/60 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 flex h-[100dvh] max-h-[100dvh] w-full max-w-md flex-col bg-white text-[#0B0B0F] shadow-2xl"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-black/10 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5" />
                <h2 className="font-display text-xl font-extrabold">Your Bag</h2>
                {hydrated && items.length > 0 && (
                  <span className="rounded-full bg-[#B6F000] px-2 py-0.5 text-[11px] font-extrabold text-[#0B0B0F]">
                    {items.reduce((s, i) => s + i.quantity, 0)}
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

            {hydrated && totals && items.length > 0 && (
              <div className="bg-[#0B0B0F] px-5 py-3 text-white">
                <div className="flex items-center gap-2 text-xs font-bold">
                  <Truck className="h-4 w-4 shrink-0 text-[#B6F000]" />
                  {totals.qualifiesForFreeShipping ? (
                    <span>Free prepaid shipping unlocked.</span>
                  ) : (
                    <span>
                      Add <strong className="text-[#B6F000]">{formatInr(totals.amountToFreeShippingPaise)}</strong> more for free shipping.
                    </span>
                  )}
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: freeShippingProgress / 100 }}
                    transition={{ duration: 0.35 }}
                    className="h-full w-full origin-left bg-[#B6F000]"
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {!hydrated || items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag className="h-10 w-10 text-[#0B0B0F]/35" />
                  <p className="mt-4 font-display text-2xl font-extrabold">Bag is empty</p>
                  <p className="mt-1 text-sm text-[#0B0B0F]/65">
                    Pick a colour-blocked roll-on, bar pack, or mouth paste.
                  </p>
                  <button
                    type="button"
                    onClick={closeCart}
                    className="mt-6 rounded-full bg-[#0B0B0F] px-6 py-3 text-xs font-extrabold uppercase tracking-[0.1em] text-white"
                  >
                    Shop Collection
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5">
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

                  {(hasSingleBar || hasSinglePaste) && (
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
                      {hasSinglePaste && (
                        <p className="mt-1 font-medium">
                          Upgrade Mouth Paste to{' '}
                          <Link href="/products/alum-mouth-paste" onClick={closeCart} className="underline">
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

            {hydrated && totals && items.length > 0 && (
              <div className="shrink-0 border-t border-black/10 bg-[#F4F5F7] px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-5">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between font-medium text-black/75">
                    <span>Subtotal</span>
                    <span>{formatInr(totals.subtotalPaise)}</span>
                  </div>
                  <div className="flex justify-between font-medium text-black/75">
                    <span>Shipping</span>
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

                <p className="mt-2 text-[11px] font-medium text-black/60">
                  Prepaid orders only via Razorpay. No COD. Free shipping above{' '}
                  {formatInr(freeShippingThresholdPaise)}.
                </p>

                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="mt-4 flex w-full items-center justify-center rounded-full bg-[#0B0B0F] px-6 py-3.5 text-sm font-extrabold uppercase tracking-[0.08em] text-white transition-transform hover:scale-[1.01]"
                >
                  Checkout · {formatInr(totals.totalPaise)}
                </Link>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
