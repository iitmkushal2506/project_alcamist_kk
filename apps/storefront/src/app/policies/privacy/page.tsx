import type { Metadata } from 'next';
import { getLiveCheckoutMode } from '@/lib/checkout-mode';
import { getStoreSettings } from '@/lib/catalog';
import { canonicalUrl, getSiteUrl } from '@/lib/site-url';
import { PolicyPageShell } from '@/components/PolicyPageShell';

const siteUrl = getSiteUrl();
const PRIVACY_TITLE = 'Privacy Policy & Personal Data Protection';
const PRIVACY_DESC =
  'Read how Alumist collects, uses, stores, and safeguards order details for guest checkout and pre-bookings under applicable Indian data protection law.';
const PRIVACY_OG = `${siteUrl}/images/og/og-home.jpg`;

export const metadata: Metadata = {
  title: PRIVACY_TITLE,
  description: PRIVACY_DESC,
  alternates: {
    canonical: canonicalUrl('/policies/privacy'),
  },
  openGraph: {
    title: `${PRIVACY_TITLE} | Alumist`,
    description: PRIVACY_DESC,
    url: canonicalUrl('/policies/privacy'),
    type: 'website',
    locale: 'en_IN',
    siteName: 'Alumist',
    images: [{ url: PRIVACY_OG, width: 1200, height: 630, alt: 'Alumist privacy policy' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${PRIVACY_TITLE} | Alumist`,
    description: PRIVACY_DESC,
    images: [{ url: PRIVACY_OG, alt: 'Alumist privacy policy' }],
  },
};

export default async function PrivacyPolicyPage() {
  const [settings, checkoutMode] = await Promise.all([
    getStoreSettings(),
    getLiveCheckoutMode(),
  ]);
  const isPrebooking = checkoutMode === 'prebooking';
  const hasGrievanceName = settings.grievance_officer_name.trim().length > 0;
  const hasGrievanceContact = settings.grievance_officer_contact.trim().length > 0;
  const hasSellerName = settings.seller_legal_name.trim().length > 0;

  return (
    <PolicyPageShell
      title="Privacy Policy"
      lastUpdated="December 2026"
      breadcrumbs={[
        { name: 'Home', href: '/' },
        { name: 'Privacy Policy', href: '/policies/privacy' },
      ]}
    >
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">1. Overview</h2>
        <p className="mt-2">
          This Privacy Policy explains how Alumist{hasSellerName ? ` (${settings.seller_legal_name})` : ''}{' '}
          collects, uses, stores, and protects personal information when you browse this website or
          {isPrebooking ? ' submit a pre-booking.' : ' place a prepaid order.'} By using this site,
          you agree to the practices described below.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          2. Information We Collect
        </h2>
        <p className="mt-2">
          Alumist currently uses <strong>guest checkout only</strong>. When you place an order, we
          collect only what is required to fulfil and track it:
        </p>
        <ul className="mt-2 list-disc space-y-1.5 pl-6">
          <li>Full name</li>
          <li>10-digit Indian mobile number (for delivery coordination and order tracking)</li>
          <li>Delivery address, locality, state, optional landmark, and 6-digit PIN code</li>
          <li>Order items, payment reference IDs, and delivery status updates</li>
        </ul>
        <p className="mt-2">
          We do <strong>not</strong> collect email addresses, send customer emails, or require
          customer accounts during checkout. Basic browser storage is used on your device solely
          to preserve your shopping bag between visits.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          3. How We Use Your Data
        </h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-6">
          <li>To verify PIN code serviceability, pricing, stock availability, and delivery fees server-side.</li>
          <li>
            {isPrebooking
              ? 'To record your pre-booking, contact you by phone call or WhatsApp to confirm the order, and arrange delivery.'
              : 'To process prepaid transactions and handle payment confirmations or refunds.'}
          </li>
          <li>To fulfil orders, coordinate local delivery, and display status updates on our Track Order page.</li>
          <li>To respond to support enquiries, damaged-item claims, and statutory grievances.</li>
          <li>To prevent abuse, spam, or fraudulent requests via server-side rate limiting.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          4. Third-Party Service Providers
        </h2>
        <p className="mt-2">
          We share only the minimum data required with trusted infrastructure partners:
        </p>
        <ul className="mt-2 list-disc space-y-1.5 pl-6">
          {!isPrebooking && (
            <li>
              <strong>Secure Online Payment Processor:</strong> UPI, card, and netbanking details are
              processed directly by our payment processor. Alumist never receives or stores your card
              numbers, CVV, or UPI PINs.
            </li>
          )}
          <li>
            <strong>Delivery Coordination:</strong> Your name, delivery address, PIN code, and
            mobile number are used solely to complete delivery of your order.
          </li>
          <li>
            <strong>Database &amp; Hosting:</strong> Order records and store data are stored using
            access-controlled cloud hosting and database infrastructure with role-based permissions.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          5. Retention &amp; Security
        </h2>
        <p className="mt-2">
          Order tracking lookups require both your order number and matching mobile number and hide
          full street addresses and personal details from public display. Personal data is retained
          only for as long as needed to fulfil orders, handle returns or disputes, and comply with
          applicable record-keeping laws.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          6. Your Rights Under Indian Data Protection Law (DPDP Act, 2023)
        </h2>
        <p className="mt-2">
          Subject to applicable law under India&apos;s Digital Personal Data Protection Act, 2023,
          you may request access to personal data associated with your order, ask for correction of
          inaccurate details, withdraw consent where applicable, or request erasure once statutory
          retention obligations have ended. You also have the right to grievance redressal through
          our designated Grievance Officer before escalating to the Data Protection Board of India.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          7. Grievance Redressal Contact
        </h2>
        <p className="mt-2">
          <strong>Email:</strong>{' '}
          <a
            href={`mailto:${settings.support_email}`}
            className="font-semibold underline underline-offset-2 hover:opacity-70"
          >
            {settings.support_email}
          </a>
          {hasGrievanceName && (
            <>
              <br />
              <strong>Grievance Officer:</strong> {settings.grievance_officer_name}
            </>
          )}
          {hasGrievanceContact && (
            <>
              <br />
              <strong>Contact:</strong> {settings.grievance_officer_contact}
            </>
          )}
        </p>
      </section>
    </PolicyPageShell>
  );
}
