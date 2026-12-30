import type { Metadata } from 'next';
import { formatInr } from '@alcamist/shared/money';
import { getLiveCheckoutMode } from '@/lib/checkout-mode';
import { getStoreSettings } from '@/lib/catalog';
import { canonicalUrl, getSiteUrl } from '@/lib/site-url';
import { PolicyPageShell } from '@/components/PolicyPageShell';

const siteUrl = getSiteUrl();
const TERMS_TITLE = 'Terms of Service for Alumist Orders & Care';
const TERMS_DESC =
  'Review Alumist terms governing pricing, pre-bookings, orders, personal care usage guidelines, intellectual property, and applicable Indian law.';
const TERMS_OG = `${siteUrl}/images/og/og-home.jpg`;

export const metadata: Metadata = {
  title: TERMS_TITLE,
  description: TERMS_DESC,
  alternates: {
    canonical: canonicalUrl('/policies/terms'),
  },
  openGraph: {
    title: `${TERMS_TITLE} | Alumist`,
    description: TERMS_DESC,
    url: canonicalUrl('/policies/terms'),
    type: 'website',
    locale: 'en_IN',
    siteName: 'Alumist',
    images: [{ url: TERMS_OG, width: 1200, height: 630, alt: 'Alumist terms of service' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${TERMS_TITLE} | Alumist`,
    description: TERMS_DESC,
    images: [{ url: TERMS_OG, alt: 'Alumist terms of service' }],
  },
};

export default async function TermsPolicyPage() {
  const [settings, checkoutMode] = await Promise.all([
    getStoreSettings(),
    getLiveCheckoutMode(),
  ]);
  const isPrebooking = checkoutMode === 'prebooking';
  const hasSellerName = settings.seller_legal_name.trim().length > 0;
  const hasSellerAddress = settings.seller_address.trim().length > 0;

  return (
    <PolicyPageShell
      title="Terms of Service"
      lastUpdated="December 2026"
      breadcrumbs={[
        { name: 'Home', href: '/' },
        { name: 'Terms of Service', href: '/policies/terms' },
      ]}
    >
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          1. Store &amp; Seller Information
        </h2>
        <p className="mt-2">
          This storefront operates under the brand name <strong>Alumist</strong>.
          {hasSellerName && (
            <>
              <br />
              <strong>Legal Entity:</strong> {settings.seller_legal_name}
            </>
          )}
          {hasSellerAddress && (
            <>
              <br />
              <strong>Registered Address:</strong> {settings.seller_address}
            </>
          )}
          <br />
          <strong>Country of Origin:</strong> {settings.country_of_origin_default}
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          {isPrebooking ? '2. Pricing, Promotions & Pre-bookings' : '2. Pricing, Promotions & Prepaid Orders'}
        </h2>
        <p className="mt-2">
          All product prices and delivery fees are listed in Indian Rupees (INR). Delivery is free
          on orders above {formatInr(settings.free_shipping_threshold_paise)}, and{' '}
          {formatInr(settings.flat_shipping_fee_paise)} flat at or below that threshold.
        </p>
        <p className="mt-2">
          {isPrebooking ? (
            <>
              We are currently accepting <strong>pre-bookings only — no payment is taken online</strong>.
              A pre-booking is a reservation request, not a confirmed sale, until we contact you by
              phone call or WhatsApp on the mobile number you provide and confirm the order and
              delivery details. All prices, stock levels, applicable discounts, and delivery fees
              are verified on the server when the pre-booking is submitted.
            </>
          ) : (
            <>
              We accept <strong>prepaid orders only</strong> through secure online payment (UPI,
              debit/credit cards, and netbanking). Cash on Delivery (COD) is not offered. Orders are
              accepted only for serviceable PIN codes. All product prices, stock levels, applicable
              discounts, and delivery fees are verified on the server before payment is created;
              client-side totals are informational only.
            </>
          )}
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          3. Order Confirmation &amp; Inventory
        </h2>
        <p className="mt-2">
          {isPrebooking
            ? 'Submitting a pre-booking reserves stock temporarily while we review it. A pre-booking becomes a confirmed order only after our team contacts you and marks it Confirmed. If an item is unavailable or details cannot be verified, we may cancel the pre-booking with no amount charged.'
            : 'An order is confirmed only once payment capture is verified by our server. In the rare event that an item sells out between checkout initiation and payment capture, we will flag the order for review and initiate a refund to your original payment method.'}
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          4. Personal Care Usage &amp; Disclaimers
        </h2>
        <p className="mt-2">
          Alumist products contain potassium alum (<em>phitkari</em>), a mineral salt that naturally
          contains aluminium. They are everyday cosmetic/personal care items—not medicines, and not
          intended to diagnose, treat, cure, or prevent any disease or medical condition.
        </p>
        <ul className="mt-2 list-disc space-y-1.5 pl-6">
          <li>
            For topical sticks and body bars, patch test on a small area of intact skin for 7 to 10
            days before regular use. Do not apply to broken, irritated, or freshly shaved skin.
          </li>
          <li>
            For Alum Spray Deo, apply 2 to 3 light mists onto clean, dry skin from about 15 cm
            away. For external use only; avoid eyes and broken or freshly shaved skin.
          </li>
          <li>
            Stop using any product immediately if redness, itching, burning, or irritation occurs.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          5. Intellectual Property &amp; Acceptable Use
        </h2>
        <p className="mt-2">
          All brand assets, text, guides, artwork, and code on this website belong to Alumist and
          may not be copied, scraped, or republished commercially without written permission. You
          agree not to attempt unauthorized access, manipulate order data, or abuse checkout or
          tracking endpoints.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          6. Limitation of Liability &amp; Governing Law
        </h2>
        <p className="mt-2">
          To the fullest extent permitted by Indian law, Alumist&apos;s liability in connection with
          any order is limited to the amount paid for that order. These Terms are governed by the
          laws of India. Consumer disputes remain subject to applicable Indian consumer protection
          frameworks and courts of competent jurisdiction. For questions about these Terms, contact{' '}
          <a
            href={`mailto:${settings.support_email}`}
            className="font-semibold underline underline-offset-2 hover:opacity-70"
          >
            {settings.support_email}
          </a>.
        </p>
      </section>
    </PolicyPageShell>
  );
}
