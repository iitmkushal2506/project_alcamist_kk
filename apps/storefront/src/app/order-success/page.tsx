import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Clock, PackageSearch, XCircle } from 'lucide-react';
import { formatInr, type PaymentStatus } from '@alcamist/shared';
import { OrderSuccessActions } from '@/components/OrderSuccessActions';
import { getActivePaymentGateway, hasActiveGatewayEnv } from '@/lib/payments';
import { reconcileGatewayOrder } from '@/lib/payments/reconcile';
import { ALL_PRODUCT_PHOTOS, getProductFrameBg } from '@/lib/product-photos';
import { getSiteUrl } from '@/lib/site-url';
import { createServiceSupabaseClient, hasServiceRoleEnv } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Order Status',
  robots: { index: false, follow: false },
};

export default async function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order } = await searchParams;
  const orderNumber = (order ?? '').trim().toUpperCase();
  const trackPath = orderNumber
    ? `/track-order?order=${encodeURIComponent(orderNumber)}`
    : '/track-order';
  const siteUrl = getSiteUrl();
  const fullTrackUrl = `${siteUrl}${trackPath}`;

  let paymentStatus: PaymentStatus | 'unknown' = 'unknown';
  let isPrebooking = false;
  let prebookingSummary: {
    totalPaise: number;
    subtotalPaise: number;
    discountPaise: number;
    taxPaise: number;
    shippingPaise: number;
    items: Array<{ id: string; product_name_snapshot: string; variant_title_snapshot: string; quantity: number; line_total_paise: number }>;
  } | null = null;

  // Never trust browser redirect alone — confirm order status server-side
  if (orderNumber && hasServiceRoleEnv()) {
    try {
      const supabase = createServiceSupabaseClient();
      const { data: orderRow } = await supabase
        .from('orders')
        .select(
          'order_number, is_prebooking, payment_gateway, payment_status, gateway_order_id, subtotal_paise, discount_paise, tax_paise, shipping_paise, total_paise, order_items(id, product_name_snapshot, variant_title_snapshot, quantity, line_total_paise)',
        )
        .eq('order_number', orderNumber)
        .maybeSingle();

      if (orderRow) {
        paymentStatus = orderRow.payment_status as PaymentStatus;
        isPrebooking = Boolean(orderRow.is_prebooking || paymentStatus === 'not_required');
        if (isPrebooking) {
          prebookingSummary = {
            subtotalPaise: Number(orderRow.subtotal_paise),
            discountPaise: Number(orderRow.discount_paise ?? 0),
            taxPaise: Number(orderRow.tax_paise ?? 0),
            shippingPaise: Number(orderRow.shipping_paise),
            totalPaise: Number(orderRow.total_paise),
            items: (orderRow.order_items ?? []) as Array<{
              id: string;
              product_name_snapshot: string;
              variant_title_snapshot: string;
              quantity: number;
              line_total_paise: number;
            }>,
          };
        } else if (
          orderRow.payment_status === 'pending' &&
          orderRow.gateway_order_id &&
          hasActiveGatewayEnv()
        ) {
          const gateway = getActivePaymentGateway();
          if (gateway.name === orderRow.payment_gateway) {
            const reconciled = await reconcileGatewayOrder(
              supabase,
              gateway,
              orderRow.gateway_order_id,
              paymentStatus,
            );
            paymentStatus = reconciled.paymentStatus;
          }
        }
      }
    } catch (err) {
      console.error('[order-success] Server verification error:', err);
    }
  }

  const isPaid = paymentStatus === 'paid';
  const isNeedsReview = paymentStatus === 'needs_review';
  const isPending = !isPrebooking && (paymentStatus === 'pending' || paymentStatus === 'unknown');
  const isFailed = paymentStatus === 'failed' || paymentStatus === 'abandoned';

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      {(isPaid || isPrebooking) && <CheckCircle2 className="mx-auto h-12 w-12 text-[#00875A]" />}
      {isNeedsReview && <AlertCircle className="mx-auto h-12 w-12 text-[#FF8A00]" />}
      {isPending && <Clock className="mx-auto h-12 w-12 text-[#1F5BFF]" />}
      {isFailed && <XCircle className="mx-auto h-12 w-12 text-[#FF4D5A]" />}

      <p className="mt-4 inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
        {isPrebooking
          ? 'Pre-booking Received'
          : isPaid
            ? 'Payment Confirmed'
            : isNeedsReview
              ? 'Under Review'
              : isFailed
                ? 'Payment Incomplete'
                : 'Confirming Payment'}
      </p>

      <h1 className="mt-3 font-display text-4xl font-extrabold text-[#0B0B0F] sm:text-5xl">
        {isPrebooking
          ? 'Pre-booking Confirmed'
          : isPaid
            ? 'Order Confirmed'
            : isNeedsReview
              ? 'Order Flagged for Review'
              : isFailed
                ? 'Payment Not Completed'
                : 'Checking Your Payment'}
      </h1>

      <p className="mt-3 text-sm leading-relaxed text-[#0B0B0F]/75 sm:text-base">
        {isPrebooking &&
          "No payment is taken now. We'll contact you on your mobile number to confirm your order and coordinate delivery."}
        {isPaid &&
          'Your prepaid payment has been verified on our server. Save your order number below to track delivery updates using your mobile number.'}
        {isNeedsReview &&
          'Your payment was received, and our team is reviewing inventory/order details before dispatch or refund. Save your order number below.'}
        {isPending &&
          'We have not confirmed final bank capture yet. Wait a minute and refresh this page, or check the Track Order page with your mobile number.'}
        {isFailed &&
          'No confirmed payment was received for this order. You can return to checkout to try again securely with UPI, card, or netbanking.'}
      </p>

      {isPaid && (
        <div className="mx-auto mt-5 max-w-md rounded-2xl border border-black/10 bg-[#F4F5F7] px-4 py-3.5 text-sm leading-relaxed text-[#0B0B0F]/80">
          <p className="font-bold text-[#0B0B0F]">Estimated delivery: within 7 working days</p>
          <p className="mt-1">
            We do not guarantee an exact delivery date, though we try our best to fulfil every
            order within 7 working days. Please be patient while we prepare your order.
          </p>
        </div>
      )}

      {orderNumber && (
        <>
          <div className="mt-6 rounded-2xl bg-[#0B0B0F] px-5 py-4 text-white">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B6F000]">
              {isPrebooking ? 'Pre-booking Number' : 'Order Number'}
            </p>
            <p className="mt-1 font-mono text-lg font-extrabold">{orderNumber}</p>
            {isPrebooking && (
              <p className="mt-1 text-xs font-medium text-white/75">
                Pre-booking, payment not taken
              </p>
            )}
          </div>
          <OrderSuccessActions orderNumber={orderNumber} trackingUrl={fullTrackUrl} />
        </>
      )}

      {isPrebooking && prebookingSummary && (
        <div className="mx-auto mt-6 rounded-2xl border border-black/10 bg-[#F4F5F7] p-5 text-left text-sm">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0B0B0F]/60">
            Pre-booking Summary
          </p>
          <ul className="mt-3 divide-y divide-black/10">
            {prebookingSummary.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                <span className="min-w-0 truncate text-[#0B0B0F]">
                  <strong>{item.product_name_snapshot}</strong> ({item.variant_title_snapshot}) ×{' '}
                  {item.quantity}
                </span>
                <span className="shrink-0 font-bold">{formatInr(Number(item.line_total_paise))}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 space-y-1 border-t border-black/10 pt-3 text-xs">
            <div className="flex justify-between text-[#0B0B0F]/70">
              <span>Subtotal</span>
              <span>{formatInr(prebookingSummary.subtotalPaise)}</span>
            </div>
            {prebookingSummary.discountPaise > 0 && (
              <div className="flex justify-between text-[#00875A]">
                <span>Discount</span>
                <span>-{formatInr(prebookingSummary.discountPaise)}</span>
              </div>
            )}
            {prebookingSummary.taxPaise > 0 && (
              <div className="flex justify-between text-[#0B0B0F]/70">
                <span>Tax</span>
                <span>{formatInr(prebookingSummary.taxPaise)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#0B0B0F]/70">
              <span>Delivery</span>
              <span>
                {prebookingSummary.shippingPaise === 0
                  ? 'Free'
                  : formatInr(prebookingSummary.shippingPaise)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-extrabold text-[#0B0B0F]">
              <span>Estimated Total (not charged)</span>
              <span>{formatInr(prebookingSummary.totalPaise)}</span>
            </div>
          </div>
        </div>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        {isFailed ? (
          <Link
            href="/checkout"
            className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#0B0B0F] px-6 py-3 text-sm font-extrabold text-white"
          >
            Return to Checkout
          </Link>
        ) : (
          <Link
            href={trackPath}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#0B0B0F] px-6 py-3 text-sm font-extrabold text-white hover:scale-[1.02]"
          >
            <PackageSearch className="h-4 w-4" />
            Track Your Order
          </Link>
        )}
        <Link
          href="/"
          className="inline-flex min-h-[48px] items-center justify-center rounded-full border-2 border-[#0B0B0F] px-6 py-3 text-sm font-extrabold text-[#0B0B0F]"
        >
          Continue Shopping
        </Link>
      </div>

      {/* Real product photo strip (non-PII so order details stay private until phone check) */}
      <div className="mx-auto mt-10 grid max-w-sm grid-cols-3 gap-3">
        {[
          { src: ALL_PRODUCT_PHOTOS.rollOnCrystal, alt: 'Alumist Crystal Roll-On Stick' },
          { src: ALL_PRODUCT_PHOTOS.bodyDeoBarPack3, alt: 'Alumist Alum Body Deo Bar Pack of 3' },
          { src: ALL_PRODUCT_PHOTOS.sprayDeoPack2, alt: 'Alumist Alum Spray Deo Pack of 2' },
        ].map((img) => (
          <div
            key={img.src}
            className="relative aspect-square overflow-hidden rounded-2xl border border-black/10 shadow-sm"
            style={{ backgroundColor: getProductFrameBg(img.src) }}
          >
            <Image
              src={img.src}
              alt={img.alt}
              fill
              sizes="120px"
              className="object-contain object-center"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
