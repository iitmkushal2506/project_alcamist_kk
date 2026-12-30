'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Clock, PackageSearch, Phone, Truck, User } from 'lucide-react';
import type { FulfillmentStatus, PaymentStatus } from '@alcamist/shared';
import { formatInr } from '@alcamist/shared/money';
import { FULFILLMENT_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '@alcamist/shared/order-status';
import { getProductFrameBg, getProductPhotoPathBySku } from '@/lib/product-photos';

interface TrackedOrderResponse {
  orderNumber: string;
  isPrebooking?: boolean;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  awbTrackingCode: string | null;
  courierName: string | null;
  deliveryPersonName: string | null;
  deliveryPersonPhone: string | null;
  expectedDeliveryTime: string | null;
  destination: string;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  items: Array<{
    id: string;
    product_name_snapshot: string;
    variant_title_snapshot: string;
    sku_snapshot?: string;
    quantity: number;
    line_total_paise: number;
  }>;
  timeline: Array<{
    id: string;
    event_type: string;
    status_to: string | null;
    message: string;
    courier_checkpoint: string | null;
    courier_location: string | null;
    occurred_at: string;
  }>;
}

export function TrackOrderClient({ initialOrderNumber = '' }: { initialOrderNumber?: string }) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrderResponse | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOrder(null);
    setLoading(true);

    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber, phone }),
      });

      const data = (await res.json()) as { error?: string; order?: TrackedOrderResponse };
      if (!res.ok || !data.order) {
        setError(data.error ?? 'Order not found.');
        setLoading(false);
        return;
      }

      setOrder(data.order);
    } catch {
      setError('Could not check order status right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
        Order Status
      </p>
      <h1 className="mt-3 font-display text-4xl font-extrabold text-[#0B0B0F] sm:text-5xl">
        Track Your Order
      </h1>
      <p className="mt-2 text-sm text-[#0B0B0F]/70">
        Enter your Alumist order number and the 10-digit mobile number used at checkout.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 grid gap-4 rounded-3xl border-2 border-[#0B0B0F] bg-white p-4 sm:grid-cols-12 sm:items-end sm:p-5"
      >
        <label className="block text-sm sm:col-span-5">
          <span className="font-bold text-[#0B0B0F]">Order number</span>
          <input
            type="text"
            required
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="ALC-20261221-AB12CD"
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-black/20 bg-[#F4F5F7] px-3.5 py-2.5 text-base uppercase text-[#0B0B0F] focus:border-[#0B0B0F] focus:outline-none"
          />
        </label>

        <label className="block text-sm sm:col-span-4">
          <span className="font-bold text-[#0B0B0F]">Mobile number</span>
          <input
            type="tel"
            required
            inputMode="numeric"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9876543210"
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-black/20 bg-[#F4F5F7] px-3.5 py-2.5 text-base text-[#0B0B0F] focus:border-[#0B0B0F] focus:outline-none"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0B0B0F] px-5 text-sm font-extrabold text-white disabled:opacity-50 sm:col-span-3"
        >
          <PackageSearch className="h-4 w-4" />
          {loading ? 'Checking...' : 'Track'}
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-2xl border border-[#FF4D5A] bg-[#FF4D5A]/10 px-4 py-3 text-sm font-medium text-[#0B0B0F]"
        >
          {error}
        </div>
      )}

      {order && (
        <div className="mt-8 space-y-6 rounded-3xl border-2 border-[#0B0B0F] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/10 pb-5">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#0B0B0F]/60">
                {order.orderNumber}
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold text-[#0B0B0F]">
                {FULFILLMENT_STATUS_LABELS[order.fulfillmentStatus] ?? order.fulfillmentStatus}
              </p>
              <p className="mt-0.5 text-xs text-[#0B0B0F]/65">Destination: {order.destination}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  order.isPrebooking || order.paymentStatus === 'not_required'
                    ? 'bg-[#FFD166] text-[#0B0B0F]'
                    : 'bg-[#F4F5F7] text-[#0B0B0F]'
                }`}
              >
                {order.isPrebooking || order.paymentStatus === 'not_required'
                  ? 'Pre-booking, payment not taken'
                  : `Payment: ${PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}`}
              </span>
              <span className="rounded-full bg-[#B6F000] px-3 py-1 text-xs font-extrabold text-[#0B0B0F]">
                {FULFILLMENT_STATUS_LABELS[order.fulfillmentStatus] ?? order.fulfillmentStatus}
              </span>
            </div>
          </div>

          {(order.deliveryPersonName || order.deliveryPersonPhone || order.expectedDeliveryTime) && (
            <div className="rounded-2xl border border-[#0B0B0F]/15 bg-[#F4F5F7] p-4 text-sm text-[#0B0B0F]">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0B0B0F]/60">
                Delivery Details
              </p>
              <div className="mt-2 space-y-1.5">
                {order.deliveryPersonName && (
                  <p className="flex items-center gap-2 font-semibold">
                    <User className="h-4 w-4 text-[#0B0B0F]/60" />
                    {order.deliveryPersonName}
                  </p>
                )}
                {order.deliveryPersonPhone && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-[#0B0B0F]/60" />
                    <a
                      href={`tel:${order.deliveryPersonPhone}`}
                      className="font-mono font-semibold underline underline-offset-2"
                    >
                      {order.deliveryPersonPhone}
                    </a>
                  </p>
                )}
                {order.expectedDeliveryTime && (
                  <p className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#0B0B0F]/60" />
                    <span>Expected: {order.expectedDeliveryTime}</span>
                  </p>
                )}
              </div>
            </div>
          )}

          {order.awbTrackingCode && (
            <div className="flex items-center gap-3 rounded-2xl bg-[#0B0B0F] p-4 text-sm text-white">
              <Truck className="h-5 w-5 text-[#B6F000]" />
              <div>
                <p className="font-bold">
                  AWB: <span className="font-mono">{order.awbTrackingCode}</span>
                </p>
                {order.courierName && (
                  <p className="text-xs text-white/75">Courier: {order.courierName}</p>
                )}
              </div>
            </div>
          )}

          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]/60">
              Items
            </h2>
            <ul className="mt-3 divide-y divide-black/10 text-sm">
              {order.items.map((item) => {
                const thumb = getProductPhotoPathBySku(item.sku_snapshot);
                return (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-black/10"
                        style={{ backgroundColor: getProductFrameBg(thumb) }}
                      >
                        <Image
                          src={thumb}
                          alt={`${item.product_name_snapshot} — ${item.variant_title_snapshot}`}
                          fill
                          sizes="48px"
                          className="object-contain object-center"
                        />
                      </div>
                      <span className="min-w-0 truncate">
                        {item.product_name_snapshot} ({item.variant_title_snapshot}) × {item.quantity}
                      </span>
                    </div>
                    <span className="shrink-0 font-bold">{formatInr(item.line_total_paise)}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 border-t border-black/10 pt-2 text-right text-sm font-extrabold text-[#0B0B0F]">
              Total Paid: {formatInr(order.totalPaise)}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]/60">
              Tracking Checkpoints
            </h2>
            <ol className="mt-4 space-y-4 border-l-2 border-[#0B0B0F] pl-5">
              {order.timeline.map((event) => (
                <li key={event.id} className="relative">
                  <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#1F5BFF]" />
                  <p className="text-sm font-bold text-[#0B0B0F]">{event.message}</p>
                  <p className="mt-0.5 text-xs text-[#0B0B0F]/60">
                    {new Date(event.occurred_at).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                    {event.courier_location ? ` · ${event.courier_location}` : ''}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
