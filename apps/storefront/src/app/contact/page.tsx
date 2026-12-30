import type { Metadata } from 'next';
import Link from 'next/link';
import { getStoreSettings } from '@/lib/catalog';
import { canonicalUrl, getSiteUrl } from '@/lib/site-url';
import { PolicyPageShell } from '@/components/PolicyPageShell';

const siteUrl = getSiteUrl();
const CONTACT_TITLE = 'Customer Support & Grievance Officer Details';
const CONTACT_DESC =
  'Reach Alumist customer support or our designated Grievance Officer for order updates, damaged-item reports, and consumer protection queries.';
const CONTACT_OG = `${siteUrl}/images/og/og-home.jpg`;

export const metadata: Metadata = {
  title: CONTACT_TITLE,
  description: CONTACT_DESC,
  alternates: {
    canonical: canonicalUrl('/contact'),
  },
  openGraph: {
    title: `${CONTACT_TITLE} | Alumist`,
    description: CONTACT_DESC,
    url: canonicalUrl('/contact'),
    type: 'website',
    locale: 'en_IN',
    siteName: 'Alumist',
    images: [{ url: CONTACT_OG, width: 1200, height: 630, alt: 'Contact Alumist customer support and grievance officer' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${CONTACT_TITLE} | Alumist`,
    description: CONTACT_DESC,
    images: [{ url: CONTACT_OG, alt: 'Contact Alumist customer support and grievance officer' }],
  },
};

export default async function ContactPage() {
  const settings = await getStoreSettings();
  const hasSupportPhone = settings.support_phone.trim().length > 0;
  const hasGrievanceName = settings.grievance_officer_name.trim().length > 0;
  const hasGrievanceContact = settings.grievance_officer_contact.trim().length > 0;
  const hasSellerName = settings.seller_legal_name.trim().length > 0;
  const hasSellerAddress = settings.seller_address.trim().length > 0;

  return (
    <PolicyPageShell
      title="Contact & Grievance Details"
      lastUpdated="December 2026"
      breadcrumbs={[
        { name: 'Home', href: '/' },
        { name: 'Contact & Grievance', href: '/contact' },
      ]}
    >
      <section className="rounded-2xl border-2 border-[#0B0B0F] bg-white p-6">
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">Customer Support</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#0B0B0F]/85">
          For order updates, dispatch queries, or damaged/wrong-item claims, keep your order number
          and the mobile number used at checkout ready. You can also check live tracking anytime on
          our{' '}
          <Link href="/track-order" className="font-semibold underline underline-offset-2 hover:opacity-70">
            Track Order
          </Link>{' '}
          page.
        </p>
        <p className="mt-3 text-sm text-[#0B0B0F]/85">
          <strong>Email:</strong>{' '}
          <a
            href={`mailto:${settings.support_email}`}
            className="font-semibold underline underline-offset-2 hover:opacity-70"
          >
            {settings.support_email}
          </a>
        </p>
        {hasSupportPhone && (
          <p className="mt-1.5 text-sm text-[#0B0B0F]/85">
            <strong>Support Phone:</strong> {settings.support_phone}
          </p>
        )}
      </section>

      <section className="rounded-2xl border-2 border-[#0B0B0F] bg-white p-6">
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          Grievance Officer (Consumer Protection E-Commerce Rules, 2020)
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#0B0B0F]/85">
          In line with India&apos;s Consumer Protection (E-Commerce) Rules, 2020, consumer
          grievances are acknowledged within <strong>48 hours</strong> of receipt and addressed
          within <strong>one month</strong> from the date of receipt.
        </p>
        <dl className="mt-4 space-y-1.5 text-sm text-[#0B0B0F]/85">
          <div>
            <dt className="inline font-bold">Email: </dt>
            <dd className="inline">
              <a
                href={`mailto:${settings.support_email}`}
                className="font-semibold underline underline-offset-2 hover:opacity-70"
              >
                {settings.support_email}
              </a>
            </dd>
          </div>
          {hasGrievanceName && (
            <div>
              <dt className="inline font-bold">Grievance Officer: </dt>
              <dd className="inline">{settings.grievance_officer_name}</dd>
            </div>
          )}
          {hasGrievanceContact && (
            <div>
              <dt className="inline font-bold">Grievance Contact: </dt>
              <dd className="inline">{settings.grievance_officer_contact}</dd>
            </div>
          )}
          {hasSellerName && (
            <div>
              <dt className="inline font-bold">Legal Entity: </dt>
              <dd className="inline">{settings.seller_legal_name}</dd>
            </div>
          )}
          {hasSellerAddress && (
            <div>
              <dt className="inline font-bold">Registered Address: </dt>
              <dd className="inline">{settings.seller_address}</dd>
            </div>
          )}
        </dl>
      </section>
    </PolicyPageShell>
  );
}
