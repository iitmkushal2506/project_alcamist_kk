import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, Compass } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Page Not Found',
  description: 'The page you requested could not be found on Alumist.',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
      <Compass className="mx-auto h-12 w-12 text-[#0B0B0F]/40" />
      <p className="mt-4 inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
        404 · Page Not Found
      </p>
      <h1 className="mt-3 font-display text-4xl font-extrabold tracking-[-0.03em] text-[#0B0B0F] sm:text-5xl">
        We couldn&apos;t find that page.
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#0B0B0F]/70 sm:text-base">
        The link may be outdated or mistyped. Jump back into the collection, read our care guides,
        or check an existing order below.
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <Link
          href="/"
          className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full bg-[#0B0B0F] px-6 text-sm font-extrabold text-white"
        >
          Back to Home <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/offers"
          className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#FFD166] px-6 text-sm font-extrabold text-[#0B0B0F]"
        >
          View Combo Offers
        </Link>
        <Link
          href="/guides"
          className="inline-flex min-h-[48px] items-center justify-center rounded-full border-2 border-[#0B0B0F] px-6 text-sm font-extrabold text-[#0B0B0F]"
        >
          Read Care Guides
        </Link>
        <Link
          href="/track-order"
          className="inline-flex min-h-[48px] items-center justify-center rounded-full border-2 border-[#0B0B0F]/25 px-6 text-sm font-extrabold text-[#0B0B0F]"
        >
          Track Your Order
        </Link>
      </div>

      <p className="mt-8 text-xs text-[#0B0B0F]/60">
        Need help? Visit our{' '}
        <Link href="/contact" className="font-semibold underline underline-offset-2">
          Contact &amp; Grievance
        </Link>{' '}
        page or browse the{' '}
        <Link href="/faq" className="font-semibold underline underline-offset-2">
          FAQ
        </Link>
        .
      </p>
    </div>
  );
}
