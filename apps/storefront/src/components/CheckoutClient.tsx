'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Lock, MapPin, ShieldCheck, ShoppingBag, Truck, X } from 'lucide-react';
import {
  BRAND_NAME,
  calculateOrderTotals,
  formatInr,
  INDIAN_STATES_AND_UTS,
  UNSERVED_PIN_MESSAGE,
  type CheckoutMode,
} from '@alcamist/shared';
import { useCartStore } from '@/lib/cart-store';
import { getComboPosterPhoto, getProductFrameBg, getProductPhotoPath } from '@/lib/product-photos';
import { useHydrated } from '@/lib/use-hydrated';

interface CashfreeCheckoutResult {
  error?: { message?: string; code?: string };
  redirect?: boolean;
  paymentDetails?: { paymentMessage?: string };
}

interface CashfreeSdkInstance {
  checkout: (options: {
    paymentSessionId: string;
    redirectTarget?: '_modal' | '_self' | '_blank' | '_top';
  }) => Promise<CashfreeCheckoutResult>;
}

declare global {
  interface Window {
    Cashfree?: (options: { mode: 'sandbox' | 'production' }) => CashfreeSdkInstance;
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (resp: unknown) => void) => void;
    };
  }
}

function loadCashfreeScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Cashfree) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://sdk.cashfree.com/js/v3/cashfree.js"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Cashfree)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Cashfree));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

type PinCheckState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'ok'; message: string }
  | { status: 'unserved'; message: string };

export function CheckoutClient({
  freeShippingThresholdPaise,
  flatShippingFeePaise,
  checkoutMode = 'prebooking',
}: {
  freeShippingThresholdPaise: number;
  flatShippingFeePaise: number;
  checkoutMode?: CheckoutMode;
}) {
  const isPrebooking = checkoutMode === 'prebooking';
  const router = useRouter();
  const hydrated = useHydrated();
  const { items, combos, promoCode, setPromoCode, clearCart } = useCartStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  // Hidden honeypot field for basic bot protection (must remain blank)
  const [website, setWebsite] = useState('');
  const formStartedAtRef = useRef<number | null>(null);
  const idempotencyKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (formStartedAtRef.current === null) formStartedAtRef.current = Date.now();
    if (idempotencyKeyRef.current === null) {
      idempotencyKeyRef.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `pb-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }
  }, []);
  const [pinState, setPinState] = useState<PinCheckState>({ status: 'idle' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useEffect(() => {
    const cleaned = pincode.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setPinState({ status: 'checking' });
      try {
        const res = await fetch('/api/pincode/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pincode: cleaned }),
          signal: controller.signal,
        });
        const data = (await res.json()) as { serviceable?: boolean; message?: string };
        if (data.serviceable) {
          setPinState({ status: 'ok', message: 'Delivery available' });
        } else {
          setPinState({
            status: 'unserved',
            message: data.message ?? UNSERVED_PIN_MESSAGE,
          });
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setPinState({ status: 'idle' });
        }
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [pincode]);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-[#0B0B0F]/65">
        Loading your bag...
      </div>
    );
  }

  const hasAnyItem = items.length > 0 || combos.length > 0;
  if (!hasAnyItem) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-[#0B0B0F]/35" />
        <h1 className="mt-4 font-display text-4xl font-extrabold text-[#0B0B0F]">Your bag is empty</h1>
        <p className="mt-2 text-sm text-[#0B0B0F]/70">
          {isPrebooking
            ? 'Add an item before submitting a pre-booking.'
            : 'Add an item before heading to prepaid checkout.'}
        </p>
        <Link
          href="/#shop"
          className="mt-6 inline-flex rounded-full bg-[#0B0B0F] px-6 py-3 text-sm font-bold text-white"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  const estimate = calculateOrderTotals({
    items: [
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
    ],
    shipping: { freeShippingThresholdPaise, flatShippingFeePaise },
  });

  const confirmServerPaymentStatus = async (orderNumber: string, gatewayOrderId: string) => {
    const verifyRes = await fetch('/api/checkout/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderNumber, gatewayOrderId }),
    });
    const verifyData = (await verifyRes.json().catch(() => ({}))) as {
      verified?: boolean;
      paymentStatus?: string;
      message?: string;
      error?: string;
    };

    if (verifyRes.ok && (verifyData.paymentStatus === 'paid' || verifyData.paymentStatus === 'needs_review')) {
      clearCart();
      router.push(`/order-success?order=${encodeURIComponent(orderNumber)}`);
      return;
    }

    if (verifyData.paymentStatus === 'pending') {
      router.push(`/order-success?order=${encodeURIComponent(orderNumber)}`);
      return;
    }

    if (verifyData.paymentStatus === 'failed') {
      setError(
        verifyData.message ||
          `Payment for order ${orderNumber} did not go through. You can retry securely below.`,
      );
      setSubmitting(false);
      return;
    }

    if (verifyData.paymentStatus === 'abandoned') {
      setStatusNote(
        `Payment window closed before completion (Order ${orderNumber}). You have not been charged — try again whenever you are ready.`,
      );
      setSubmitting(false);
      return;
    }

    setError(
      verifyData.error ||
        `We could not confirm payment yet for order ${orderNumber}. Check the Track Order page with your mobile number before retrying.`,
    );
    setSubmitting(false);
  };

  const isPinBlocked = pinState.status === 'unserved' || pinState.status === 'checking';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinState.status === 'unserved') {
      setError(UNSERVED_PIN_MESSAGE);
      return;
    }

    setError(null);
    setStatusNote(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/checkout/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          addressLine1,
          addressLine2,
          city,
          state,
          pincode,
          promoCode: promoCode.trim() || undefined,
          idempotencyKey: idempotencyKeyRef.current ?? undefined,
          website,
          formStartedAt: formStartedAtRef.current ?? undefined,
          items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          combos: combos.map((c) => ({
            comboId: c.comboId,
            selectedVariantIds: c.selections.map((s) => s.variantId),
            quantity: c.quantity,
          })),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        mode?: 'prebooking' | 'paid';
        orderNumber?: string;
        paymentStatus?: string;
        gateway?: 'cashfree' | 'razorpay';
        gatewayOrderId?: string;
        paymentSessionId?: string;
        checkoutMode?: 'sandbox' | 'production';
        amountPaise?: number;
        currency?: string;
        publicCheckoutKey?: string;
      };

      // Pre-booking success path: never load Razorpay or any gateway script
      if (data.mode === 'prebooking' && res.ok && data.orderNumber) {
        clearCart();
        idempotencyKeyRef.current = null;
        router.push(`/order-success?order=${encodeURIComponent(data.orderNumber)}`);
        return;
      }

      if (!res.ok || !data.gatewayOrderId || !data.orderNumber) {
        setError(data.error ?? 'Could not submit your order. Please check your details.');
        if (res.status === 422) {
          setPinState({ status: 'unserved', message: data.error ?? UNSERVED_PIN_MESSAGE });
        }
        setSubmitting(false);
        return;
      }

      const orderNumber = data.orderNumber;
      const gatewayOrderId = data.gatewayOrderId;

      if (data.gateway === 'razorpay') {
        if (!data.publicCheckoutKey) {
          setError('Payment checkout key is missing.');
          setSubmitting(false);
          return;
        }
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setError('Could not load secure payment checkout. Check your connection and try again.');
          setSubmitting(false);
          return;
        }
        const rzp = new window.Razorpay({
          key: data.publicCheckoutKey,
          amount: data.amountPaise,
          currency: data.currency ?? 'INR',
          name: BRAND_NAME,
          description: `Order ${orderNumber}`,
          order_id: gatewayOrderId,
          prefill: { name: customerName, contact: customerPhone },
          theme: { color: '#0B0B0F' },
          handler: async (resp: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            const verifyRes = await fetch('/api/checkout/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderNumber,
                gatewayOrderId: resp.razorpay_order_id,
                gatewayPaymentId: resp.razorpay_payment_id,
                signature: resp.razorpay_signature,
              }),
            });
            if (verifyRes.ok) {
              clearCart();
              router.push(`/order-success?order=${encodeURIComponent(orderNumber)}`);
            } else {
              setError('Payment signature could not be verified. Save your order number and contact support.');
              setSubmitting(false);
            }
          },
          modal: {
            ondismiss: () => {
              setStatusNote(
                `Payment window closed before completion (Order ${orderNumber}). Try again whenever you are ready.`,
              );
              setSubmitting(false);
            },
          },
        });
        rzp.on('payment.failed', () => {
          setError('Payment did not go through. You can retry with another UPI app, card, or bank.');
          setSubmitting(false);
        });
        rzp.open();
        return;
      }

      // Dormant Cashfree path (active only when PAYMENT_GATEWAY=cashfree)
      if (!data.paymentSessionId) {
        setError('Could not start payment session. Please try again.');
        setSubmitting(false);
        return;
      }

      const loaded = await loadCashfreeScript();
      if (!loaded || !window.Cashfree) {
        setError('Could not load secure payment checkout. Check your connection and try again.');
        setSubmitting(false);
        return;
      }

      const cashfree = window.Cashfree({
        mode: data.checkoutMode === 'production' ? 'production' : 'sandbox',
      });

      const result = await cashfree.checkout({
        paymentSessionId: data.paymentSessionId,
        redirectTarget: '_modal',
      });

      if (result?.redirect) return;
      await confirmServerPaymentStatus(orderNumber, gatewayOrderId);
    } catch {
      setError('Network error while starting checkout. Please try again.');
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 block h-12 min-h-[48px] w-full rounded-xl border border-black/15 bg-white px-3.5 text-base text-[#0B0B0F] placeholder:text-black/40 transition-colors focus:border-[#0B0B0F] focus:outline-none focus:ring-2 focus:ring-[#0B0B0F]/10';
  const labelTextClass = 'block text-xs font-extrabold uppercase tracking-[0.06em] text-[#0B0B0F]/80';

  const remainingForFreeShipping = estimate.amountToFreeShippingPaise;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8">
        <p className="inline-flex rounded-full bg-[#B6F000] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0B0B0F]">
          {isPrebooking ? 'Pre-book now · Pay later · ₹0 due today' : 'Guest Checkout · Prepaid Only'}
        </p>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.02em] text-[#0B0B0F] sm:text-5xl">
          Delivery Details
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#0B0B0F]/70">
          {isPrebooking
            ? "No payment is taken now. We'll contact you to confirm your order. "
            : 'No account or email needed. '}
          Enter your mobile number so you can track your order anytime on our{' '}
          <Link
            href="/track-order"
            className="font-semibold text-[#0B0B0F] underline underline-offset-2 hover:opacity-70"
          >
            Track Order
          </Link>{' '}
          page.
        </p>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-2xl border border-[#FF4D5A] bg-[#FF4D5A]/10 px-4 py-3 text-sm font-medium text-[#0B0B0F]"
            >
              {error}
            </div>
          )}

          {statusNote && (
            <div
              role="status"
              className="mb-5 rounded-2xl border border-[#FF8A00] bg-[#FF8A00]/10 px-4 py-3 text-sm font-medium text-[#0B0B0F]"
            >
              {statusNote}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-3xl border border-black/10 bg-white p-5 shadow-sm sm:p-7"
          >
            {/* Contact */}
            <div className="space-y-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]/50">
                1 · Contact
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block min-w-0">
                  <span className={labelTextClass}>Full name *</span>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
                    className={inputClass}
                  />
                </label>

                <label className="block min-w-0">
                  <span className={labelTextClass}>Mobile number (India) *</span>
                  <input
                    type="tel"
                    required
                    inputMode="numeric"
                    autoComplete="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className={inputClass}
                  />
                </label>
              </div>
            </div>

            {/* Address */}
            <div className="space-y-4 border-t border-black/10 pt-6">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]/50">
                2 · Delivery Address
              </p>

              <label className="block">
                <span className={labelTextClass}>Flat / House no. &amp; Street *</span>
                <input
                  type="text"
                  required
                  autoComplete="street-address"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  placeholder="House / flat number and street"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className={labelTextClass}>Landmark / Apartment (optional)</span>
                <input
                  type="text"
                  autoComplete="address-line2"
                  value={addressLine2}
                  onChange={(e) => setAddressLine2(e.target.value)}
                  placeholder="Nearby landmark"
                  className={inputClass}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-12">
                <label className="block min-w-0 sm:col-span-5">
                  <span className={labelTextClass}>Locality / City *</span>
                  <input
                    type="text"
                    required
                    autoComplete="address-level2"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Locality or city"
                    className={inputClass}
                  />
                </label>

                <label className="block min-w-0 sm:col-span-4">
                  <span className={labelTextClass}>State *</span>
                  <div className="relative mt-1.5">
                    <select
                      required
                      autoComplete="address-level1"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className="block h-12 min-h-[48px] w-full appearance-none rounded-xl border border-black/15 bg-white pl-3.5 pr-10 text-base text-[#0B0B0F] transition-colors focus:border-[#0B0B0F] focus:outline-none focus:ring-2 focus:ring-[#0B0B0F]/10"
                    >
                      <option value="">Select state</option>
                      {INDIAN_STATES_AND_UTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0B0B0F]/55"
                    />
                  </div>
                </label>

                <label className="block min-w-0 sm:col-span-3">
                  <span className={labelTextClass}>PIN code *</span>
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    autoComplete="postal-code"
                    pattern="[1-9][0-9]{5}"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => {
                      const next = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setPincode(next);
                      setPinState(next.length === 6 ? { status: 'checking' } : { status: 'idle' });
                    }}
                    placeholder="6-digit PIN"
                    className={inputClass}
                  />
                </label>
              </div>

              {pinState.status === 'checking' && (
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0B0B0F]/65">
                  <MapPin className="h-3.5 w-3.5" /> Checking PIN code...
                </p>
              )}
              {pinState.status === 'ok' && (
                <p className="flex items-center gap-1.5 rounded-xl bg-[#00875A]/10 px-3 py-2 text-xs font-bold text-[#00875A]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" /> {pinState.message}
                </p>
              )}
              {pinState.status === 'unserved' && (
                <p
                  role="alert"
                  className="flex items-center gap-1.5 rounded-xl border border-[#FF4D5A] bg-[#FF4D5A]/10 px-3 py-2 text-xs font-bold text-[#0B0B0F]"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FF4D5A]" /> {pinState.message}
                </p>
              )}
            </div>

            {/* Promo code */}
            <div className="space-y-2 border-t border-black/10 pt-6">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]/50">
                3 · Promo Code
              </p>
              <div className="block">
                <label htmlFor="checkout-promo-code" className={labelTextClass}>
                  Promo code (optional)
                </label>
                <div className="relative mt-1.5 w-full sm:max-w-sm">
                  <input
                    id="checkout-promo-code"
                    type="text"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Enter promo code"
                    className="block h-12 min-h-[48px] w-full rounded-xl border border-black/15 bg-white pl-3.5 pr-10 text-base uppercase tracking-[0.04em] text-[#0B0B0F] placeholder:normal-case placeholder:tracking-normal placeholder:text-black/40 transition-colors focus:border-[#0B0B0F] focus:outline-none focus:ring-2 focus:ring-[#0B0B0F]/10"
                  />
                  {promoCode && (
                    <button
                      type="button"
                      onClick={() => setPromoCode('')}
                      aria-label="Clear promo code"
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#0B0B0F]/55 hover:bg-black/5 hover:text-[#0B0B0F]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-[#0B0B0F]/60">
                  Discounts are checked and applied on the server when payment opens.
                </p>
              </div>
            </div>

            <div className="border-t border-black/10 pt-6">
              {/* Hidden honeypot field — human visitors leave this blank */}
              <div className="hidden" aria-hidden="true">
                <label>
                  Website
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting || isPinBlocked}
                className="flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0B0B0F] px-6 py-4 text-sm font-extrabold uppercase tracking-[0.06em] text-white transition-transform active:scale-[0.99] [@media(hover:hover)]:hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Lock className="h-4 w-4" />
                {submitting
                  ? isPrebooking
                    ? 'Submitting Pre-booking...'
                    : 'Opening Secure Checkout...'
                  : pinState.status === 'unserved'
                    ? 'PIN Code Not Serviceable'
                    : isPrebooking
                      ? 'Pre-book now'
                      : `Pay Prepaid · Est. ${formatInr(estimate.totalPaise)}`}
              </button>

              <p className="mt-3 text-center text-xs leading-relaxed font-semibold text-[#0B0B0F]/75">
                {isPrebooking
                  ? "Pre-book now & pay later — ₹0 due today. We'll contact you to confirm your order before payment."
                  : 'Final prices, stock, promo discounts, and delivery fees are re-verified on our server before secure online payment. No Cash on Delivery.'}
              </p>
            </div>
          </form>
        </div>

        <aside className="lg:sticky lg:top-24 lg:col-span-5">
          <div className="rounded-3xl border border-black/10 bg-[#F4F5F7] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">Order Summary</h2>
              <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#0B0B0F]/70">
                {items.reduce((sum, i) => sum + i.quantity, 0) +
                  combos.reduce((sum, c) => sum + c.quantity, 0)}{' '}
                item
                {items.reduce((sum, i) => sum + i.quantity, 0) +
                  combos.reduce((sum, c) => sum + c.quantity, 0) ===
                1
                  ? ''
                  : 's'}
              </span>
            </div>

            <ul className="mt-5 divide-y divide-black/10">
              {combos.map((combo) => {
                const comboPoster = getComboPosterPhoto(
                  combo.comboTitle,
                  combo.selections.map((s) => s.category),
                );
                return (
                  <li
                    key={combo.key}
                    className="flex items-start justify-between gap-3 py-3.5 text-sm"
                  >
                    <div className="flex min-w-0 items-start gap-3">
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
                        <span className="inline-flex rounded-full bg-[#FFD166] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.06em] text-[#0B0B0F]">
                          Combo × {combo.quantity}
                        </span>
                        <p className="mt-1 font-bold text-[#0B0B0F]">{combo.comboTitle}</p>
                        <ul className="mt-1 space-y-0.5 text-xs text-[#0B0B0F]/65">
                          {combo.selections.map((sel, idx) => (
                            <li key={`${combo.key}-${idx}`}>
                              • {sel.productName}: {sel.variantTitle}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <span className="shrink-0 font-bold text-[#0B0B0F]">
                      {formatInr(combo.comboPricePaise * combo.quantity)}
                    </span>
                  </li>
                );
              })}
              {items.map((item) => {
                const thumb =
                  getProductPhotoPath(item.category, item.variantTitle) ??
                  '/images/products/roll-on-crystal.webp';
                return (
                  <li
                    key={item.variantId}
                    className="flex items-center justify-between gap-3 py-3.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-black/10"
                        style={{ backgroundColor: getProductFrameBg(thumb) }}
                      >
                        <Image
                          src={thumb}
                          alt={`${item.productName} — ${item.variantTitle}`}
                          fill
                          sizes="56px"
                          className="object-contain object-center"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#0B0B0F]">{item.productName}</p>
                        <p className="text-xs text-[#0B0B0F]/60">
                          {item.variantTitle} × {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-bold text-[#0B0B0F]">
                      {formatInr(item.pricePaise * item.quantity)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 space-y-2 border-t border-black/10 pt-4 text-sm">
              <div className="flex justify-between text-[#0B0B0F]/75">
                <span>Subtotal</span>
                <span className="font-medium text-[#0B0B0F]">
                  {formatInr(estimate.subtotalPaise)}
                </span>
              </div>
              <div className="flex justify-between text-[#0B0B0F]/75">
                <span>Delivery</span>
                <span>
                  {estimate.shippingPaise === 0 ? (
                    <span className="font-bold text-[#00875A]">Free</span>
                  ) : (
                    formatInr(estimate.shippingPaise)
                  )}
                </span>
              </div>
              {promoCode.trim() && (
                <div className="flex items-center justify-between gap-2 text-xs text-[#0B0B0F]/75">
                  <span>Promo code</span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-mono font-bold uppercase text-[#0B0B0F]">
                    {promoCode.trim()} · verified at payment
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-black/10 pt-3 text-base font-extrabold text-[#0B0B0F]">
                <span>Estimated Total</span>
                <span>{formatInr(estimate.totalPaise)}</span>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 rounded-2xl bg-white p-4 text-xs leading-relaxed text-[#0B0B0F]/75">
              <div className="flex items-start gap-2.5">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#00875A]" />
                <p>
                  {remainingForFreeShipping === 0
                    ? 'You qualify for free delivery on this order.'
                    : `Add ${formatInr(remainingForFreeShipping)} more for free delivery (free above ${formatInr(freeShippingThresholdPaise)}).`}{' '}
                  Currently delivering in Delhi, Gurgaon, Faridabad, Noida, Greater Noida,
                  Ghaziabad, and Chandigarh.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0B0B0F]" />
                <p>
                  {isPrebooking
                    ? "No payment is taken now. We'll contact you to confirm your order."
                    : 'Prepaid UPI, cards & netbanking via secure online payment.'}
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
