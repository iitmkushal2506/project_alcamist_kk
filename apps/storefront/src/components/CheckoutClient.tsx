'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Lock, ShoppingBag, Truck } from 'lucide-react';
import {
  calculateOrderTotals,
  formatInr,
  INDIAN_STATES_AND_UTS,
} from '@alcamist/shared';
import { useCartStore } from '@/lib/cart-store';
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
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutClient({
  freeShippingThresholdPaise,
  flatShippingFeePaise,
}: {
  freeShippingThresholdPaise: number;
  flatShippingFeePaise: number;
}) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { items, promoCode, setPromoCode, clearCart } = useCartStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Maharashtra');
  const [pincode, setPincode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-[#0B0B0F]/65">
        Loading your bag...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-[#0B0B0F]/35" />
        <h1 className="mt-4 font-display text-4xl font-extrabold text-[#0B0B0F]">Your bag is empty</h1>
        <p className="mt-2 text-sm text-[#0B0B0F]/70">
          Add an item before heading to prepaid checkout.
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
    items: items.map((i) => ({
      variantId: i.variantId,
      unitPricePaise: i.pricePaise,
      mrpPaise: i.mrpPaise,
      quantity: i.quantity,
    })),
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
        `We could not confirm payment yet for order ${orderNumber}. Check /track-order with your mobile number before retrying.`,
    );
    setSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
          items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        orderNumber?: string;
        gateway?: 'cashfree' | 'razorpay';
        gatewayOrderId?: string;
        paymentSessionId?: string;
        checkoutMode?: 'sandbox' | 'production';
        amountPaise?: number;
        currency?: string;
        publicCheckoutKey?: string;
      };

      if (!res.ok || !data.gatewayOrderId || !data.orderNumber) {
        setError(data.error ?? 'Could not initiate checkout. Please check your details.');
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
          name: 'ALUMIST',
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
          modal: { ondismiss: () => setSubmitting(false) },
        });
        rzp.on('payment.failed', () => {
          setError('Payment did not go through. You can retry with another UPI app, card, or bank.');
          setSubmitting(false);
        });
        rzp.open();
        return;
      }

      // Active gateway: Cashfree JS SDK v3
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

      if (result?.redirect) {
        // Cashfree is redirecting the browser to return_url (/order-success?order=...)
        return;
      }

      if (result?.error) {
        // Even on modal error/close, reconcile server-side once in case bank capture succeeded
        await confirmServerPaymentStatus(orderNumber, gatewayOrderId);
        return;
      }

      // Modal completed OR closed by user — always confirm payment status server-side
      await confirmServerPaymentStatus(orderNumber, gatewayOrderId);
    } catch {
      setError('Network error while starting checkout. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0B0B0F]/60">
          Guest Checkout · Prepaid Only
        </p>
        <h1 className="mt-2 font-display text-4xl font-extrabold text-[#0B0B0F]">
          Delivery Details
        </h1>
        <p className="mt-2 text-sm text-[#0B0B0F]/70">
          No account or email needed. Enter your mobile number so you can track your order anytime
          at <code>/track-order</code>.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-[#FF4D5A] bg-[#FF4D5A]/10 px-4 py-3 text-sm font-medium text-[#0B0B0F]"
          >
            {error}
          </div>
        )}

        {statusNote && (
          <div
            role="status"
            className="mt-5 rounded-2xl border border-[#FF8A00] bg-[#FF8A00]/10 px-4 py-3 text-sm font-medium text-[#0B0B0F]"
          >
            {statusNote}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-bold text-[#0B0B0F]">Full name *</span>
              <input
                type="text"
                required
                autoComplete="name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Aarav Sharma"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-black/20 bg-white px-3.5 py-2.5 text-base text-[#0B0B0F] focus:border-[#0B0B0F] focus:outline-none"
              />
            </label>

            <label className="block text-sm">
              <span className="font-bold text-[#0B0B0F]">Mobile number (India) *</span>
              <input
                type="tel"
                required
                inputMode="numeric"
                autoComplete="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="9876543210"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-black/20 bg-white px-3.5 py-2.5 text-base text-[#0B0B0F] focus:border-[#0B0B0F] focus:outline-none"
              />
            </label>
          </div>

          <label className="block text-sm">
            <span className="font-bold text-[#0B0B0F]">Flat / House no. &amp; Street *</span>
            <input
              type="text"
              required
              autoComplete="street-address"
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              placeholder="12B, Indiranagar 100 Feet Road"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-black/20 bg-white px-3.5 py-2.5 text-base text-[#0B0B0F] focus:border-[#0B0B0F] focus:outline-none"
            />
          </label>

          <label className="block text-sm">
            <span className="font-bold text-[#0B0B0F]">Landmark / Apartment (optional)</span>
            <input
              type="text"
              autoComplete="address-line2"
              value={addressLine2}
              onChange={(e) => setAddressLine2(e.target.value)}
              placeholder="Near Metro Station"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-black/20 bg-white px-3.5 py-2.5 text-base text-[#0B0B0F] focus:border-[#0B0B0F] focus:outline-none"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm">
              <span className="font-bold text-[#0B0B0F]">City *</span>
              <input
                type="text"
                required
                autoComplete="address-level2"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Bengaluru"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-black/20 bg-white px-3.5 py-2.5 text-base text-[#0B0B0F] focus:border-[#0B0B0F] focus:outline-none"
              />
            </label>

            <label className="block text-sm">
              <span className="font-bold text-[#0B0B0F]">State *</span>
              <select
                required
                autoComplete="address-level1"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-black/20 bg-white px-3.5 py-2.5 text-base text-[#0B0B0F] focus:border-[#0B0B0F] focus:outline-none"
              >
                {INDIAN_STATES_AND_UTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm">
              <span className="font-bold text-[#0B0B0F]">PIN code *</span>
              <input
                type="text"
                required
                inputMode="numeric"
                autoComplete="postal-code"
                pattern="[1-9][0-9]{5}"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="560038"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-black/20 bg-white px-3.5 py-2.5 text-base text-[#0B0B0F] focus:border-[#0B0B0F] focus:outline-none"
              />
            </label>
          </div>

          <label className="block text-sm">
            <span className="font-bold text-[#0B0B0F]">Promo code (optional)</span>
            <input
              type="text"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
              placeholder="Enter code"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-black/20 bg-white px-3.5 py-2.5 text-base uppercase text-[#0B0B0F] focus:border-[#0B0B0F] focus:outline-none sm:max-w-xs"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#0B0B0F] px-6 py-4 text-sm font-extrabold uppercase tracking-[0.06em] text-white transition-transform [@media(hover:hover)]:hover:scale-[1.01] disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {submitting
              ? 'Opening Secure Checkout...'
              : `Pay Prepaid · Est. ${formatInr(estimate.totalPaise)}`}
          </button>

          <p className="text-center text-[11px] font-medium text-[#0B0B0F]/60">
            Final prices, stock, promo discounts, and shipping are re-verified on our server before
            secure online payment. No Cash on Delivery.
          </p>
        </form>
      </div>

      <aside className="lg:col-span-5">
        <div className="rounded-3xl border border-black/10 bg-[#F4F5F7] p-6">
          <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">Order Summary</h2>
          <ul className="mt-5 divide-y divide-black/10">
            {items.map((item) => (
              <li key={item.variantId} className="flex items-start justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-bold text-[#0B0B0F]">{item.productName}</p>
                  <p className="text-xs text-[#0B0B0F]/60">
                    {item.variantTitle} × {item.quantity}
                  </p>
                </div>
                <span className="font-bold text-[#0B0B0F]">
                  {formatInr(item.pricePaise * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2 border-t border-black/10 pt-4 text-sm">
            <div className="flex justify-between text-[#0B0B0F]/75">
              <span>Subtotal</span>
              <span>{formatInr(estimate.subtotalPaise)}</span>
            </div>
            <div className="flex justify-between text-[#0B0B0F]/75">
              <span>Shipping</span>
              <span>
                {estimate.shippingPaise === 0 ? (
                  <span className="font-bold text-[#00875A]">Free</span>
                ) : (
                  formatInr(estimate.shippingPaise)
                )}
              </span>
            </div>
            <div className="flex justify-between border-t border-black/10 pt-3 text-base font-extrabold text-[#0B0B0F]">
              <span>Estimated Total</span>
              <span>{formatInr(estimate.totalPaise)}</span>
            </div>
          </div>

          <div className="mt-5 flex items-start gap-2 rounded-2xl bg-white p-3.5 text-xs text-[#0B0B0F]/75">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#00875A]" />
            <p>
              Free shipping above {formatInr(freeShippingThresholdPaise)}. Any valid promo code is
              applied server-side before creating your secure online payment order.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
