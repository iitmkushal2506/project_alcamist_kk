import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Clock, PackageSearch, XCircle } from 'lucide-react';
import type { PaymentStatus } from '@alcamist/shared';
import { getActivePaymentGateway, hasActiveGatewayEnv } from '@/lib/payments';
import { reconcileGatewayOrder } from '@/lib/payments/reconcile';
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
  const trackUrl = orderNumber
    ? `/track-order?order=${encodeURIComponent(orderNumber)}`
    : '/track-order';

  let paymentStatus: PaymentStatus | 'unknown' = 'unknown';

  // Never trust browser redirect alone — confirm order status server-side
  if (orderNumber && hasServiceRoleEnv()) {
    try {
      const supabase = createServiceSupabaseClient();
      const { data: orderRow } = await supabase
        .from('orders')
        .select('order_number, payment_gateway, payment_status, gateway_order_id')
        .eq('order_number', orderNumber)
        .maybeSingle();

      if (orderRow) {
        paymentStatus = orderRow.payment_status as PaymentStatus;
        if (
          orderRow.payment_status === 'pending' &&
          orderRow.payment_gateway === 'cashfree' &&
          orderRow.gateway_order_id &&
          hasActiveGatewayEnv()
        ) {
          const gateway = getActivePaymentGateway();
          const reconciled = await reconcileGatewayOrder(
            supabase,
            gateway,
            orderRow.gateway_order_id,
            paymentStatus,
          );
          paymentStatus = reconciled.paymentStatus;
        }
      }
    } catch (err) {
      console.error('[order-success] Server verification error:', err);
    }
  }

  const isPaid = paymentStatus === 'paid';
  const isNeedsReview = paymentStatus === 'needs_review';
  const isPending = paymentStatus === 'pending' || paymentStatus === 'unknown';
  const isFailed = paymentStatus === 'failed' || paymentStatus === 'abandoned';

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      {isPaid && <CheckCircle2 className="mx-auto h-12 w-12 text-[#00875A]" />}
      {isNeedsReview && <AlertCircle className="mx-auto h-12 w-12 text-[#FF8A00]" />}
      {isPending && <Clock className="mx-auto h-12 w-12 text-[#1F5BFF]" />}
      {isFailed && <XCircle className="mx-auto h-12 w-12 text-[#FF4D5A]" />}

      <p className="mt-4 inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
        {isPaid
          ? 'Payment Confirmed'
          : isNeedsReview
            ? 'Under Review'
            : isFailed
              ? 'Payment Incomplete'
              : 'Confirming Payment'}
      </p>

      <h1 className="mt-3 font-display text-4xl font-extrabold text-[#0B0B0F] sm:text-5xl">
        {isPaid
          ? 'Order Confirmed'
          : isNeedsReview
            ? 'Order Flagged for Review'
            : isFailed
              ? 'Payment Not Completed'
              : 'Checking Your Payment'}
      </h1>

      <p className="mt-3 text-sm leading-relaxed text-[#0B0B0F]/75 sm:text-base">
        {isPaid &&
          'Your prepaid payment has been verified on our server. Save your order number below to track live updates with your mobile number.'}
        {isNeedsReview &&
          'Your payment was received, and our team is reviewing inventory/order details before dispatch or refund. Save your order number below.'}
        {isPending &&
          'We have not confirmed final bank capture yet. Wait a minute and refresh this page, or check /track-order with your mobile number—we never confirm orders from redirects alone.'}
        {isFailed &&
          'No confirmed payment was received for this order. You can return to checkout to try again securely with UPI, card, or netbanking.'}
      </p>

      {orderNumber && (
        <div className="mt-6 rounded-2xl bg-[#0B0B0F] px-5 py-4 text-white">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B6F000]">
            Order Number
          </p>
          <p className="mt-1 font-mono text-lg font-extrabold">{orderNumber}</p>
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
            href={trackUrl}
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
    </div>
  );
}
