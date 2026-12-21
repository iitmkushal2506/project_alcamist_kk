import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, PackageSearch } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Order Confirmed',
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

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <CheckCircle2 className="mx-auto h-12 w-12 text-[#00875A]" />
      <p className="mt-4 inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
        Thank You
      </p>
      <h1 className="mt-3 font-display text-4xl font-extrabold text-[#0B0B0F] sm:text-5xl">
        Order Received
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#0B0B0F]/75 sm:text-base">
        Save your order number below. Because we do not send emails yet, use the tracking link
        with your mobile number to check live payment and courier updates.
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
        <Link
          href={trackUrl}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0B0B0F] px-6 py-3 text-sm font-extrabold text-white hover:scale-[1.02]"
        >
          <PackageSearch className="h-4 w-4" />
          Track Your Order
        </Link>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-full border-2 border-[#0B0B0F] px-6 py-3 text-sm font-extrabold text-[#0B0B0F]"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
