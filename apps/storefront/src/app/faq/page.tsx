import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { formatInr } from '@alcamist/shared/money';
import { getLiveCheckoutMode } from '@/lib/checkout-mode';
import { getStoreSettings } from '@/lib/catalog';
import { ALL_PRODUCT_PHOTOS, getProductFrameBg } from '@/lib/product-photos';
import { canonicalUrl, getSiteUrl } from '@/lib/site-url';
import { Breadcrumbs } from '@/components/Breadcrumbs';

const siteUrl = getSiteUrl();
const FAQ_TITLE = 'Frequently Asked Questions About Alumist Care';
const FAQ_DESC =
  'Answers about potassium alum (phitkari) roll-on sticks, body deo bars, spray deo, patch testing, order tracking, shipping rules, and return policies.';
const FAQ_OG = `${siteUrl}/images/og/og-home.jpg`;

export const metadata: Metadata = {
  title: FAQ_TITLE,
  description: FAQ_DESC,
  alternates: {
    canonical: canonicalUrl('/faq'),
  },
  openGraph: {
    title: `${FAQ_TITLE} | Alumist`,
    description: FAQ_DESC,
    url: canonicalUrl('/faq'),
    type: 'website',
    locale: 'en_IN',
    siteName: 'Alumist',
    images: [{ url: FAQ_OG, width: 1200, height: 630, alt: 'Alumist frequently asked questions' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${FAQ_TITLE} | Alumist`,
    description: FAQ_DESC,
    images: [{ url: FAQ_OG, alt: 'Alumist frequently asked questions' }],
  },
};

export const revalidate = 60;

export default async function FaqPage() {
  const [settings, checkoutMode] = await Promise.all([
    getStoreSettings(),
    getLiveCheckoutMode(),
  ]);
  const isPrebooking = checkoutMode === 'prebooking';
  const freeThreshold = formatInr(settings.free_shipping_threshold_paise);
  const flatFee = formatInr(settings.flat_shipping_fee_paise);

  const groups = [
    {
      heading: 'Products & Ingredients',
      items: [
        {
          q: 'Is potassium alum (phitkari) aluminium-free or chemical-free?',
          a: 'No. Potassium alum (KAl(SO₄)₂·12H₂O) is a mineral chemical compound that naturally contains aluminium. It differs from smaller synthetic aluminium salts used in antiperspirants because it stays on the skin surface to help manage odour rather than plugging sweat ducts.',
        },
        {
          q: 'Will a crystal roll-on stick stop sweating?',
          a: 'No. A potassium alum stick is a deodorant, not an antiperspirant. Normal perspiration continues while the surface salt film helps limit odour-causing bacteria on clean skin.',
        },
        {
          q: 'What variants are available in the Crystal Roll-On Stick?',
          a: 'All 12 Crystal Roll-On Sticks share the same solid potassium alum base in a 60g format: Crystal (plain mineral), Aloe Vera, Turmeric, Rose, Charcoal, Cool Mint, Lavender, Manjistha, Musk, Sandalwood, Coffee, and Palash. Introduce one variant at a time after patch testing.',
        },
        {
          q: 'How is the Alum Spray Deo different from the Crystal Roll-On Stick?',
          a: 'Both rely on potassium alum (phitkari) for everyday odour control without blocking sweat ducts. The roll-on stick is a solid mineral stone you dampen lightly and glide on; the spray deo is a touch-free liquid mist offered as a Pack of 2 (2 × 100ml) or Single 100ml bottle. Spray 2 to 3 light mists onto clean, dry underarms from about 15 cm away and let air-dry before dressing.',
        },
      ],
    },
    {
      heading: 'Usage, Safety & Storage',
      items: [
        {
          q: 'How should I patch test a new stick or bar?',
          a: 'Apply a small amount to the inside of your forearm or bend of your elbow twice daily for 7 to 10 days using gentle pressure. Stop immediately and wash with plain water if redness, itching, stinging, swelling, or a rash appears.',
        },
        {
          q: 'Can I apply the crystal stick right after shaving?',
          a: 'Avoid applying immediately after shaving, waxing, or onto broken or irritated skin. Wait until skin feels calm and intact, since high mineral salt concentrations can sting freshly abraded skin.',
        },
        {
          q: 'How do I keep the stick and solid body bar from melting in humid weather?',
          a: 'After using the crystal stick, rinse the tip briefly, pat dry with a clean cloth, and air it out uncapped for 10 to 15 minutes before closing. Keep the solid Body Deo Bar on a slotted draining dish away from direct shower spray, and store unused backups in a cool, dry drawer.',
        },
      ],
    },
    {
      heading: 'Orders, Payments, Delivery & Returns',
      items: [
        {
          q: isPrebooking
            ? 'Do I need to pay now to pre-book?'
            : 'What payment methods do you accept? Is Cash on Delivery (COD) available?',
          a: isPrebooking
            ? "No payment is taken now. A pre-booking reserves your selected items without charging you. It is not a confirmed sale until we contact you by phone call or WhatsApp on the mobile number you entered to confirm your order and delivery details."
            : 'We accept prepaid orders only through secure online payment (UPI, debit/credit cards, and netbanking). Cash on Delivery (COD) is not available.',
        },
        {
          q: 'How much does delivery cost and do you deliver to my PIN code?',
          a: `We currently deliver in Delhi, Gurgaon, Faridabad, Noida, Greater Noida, Ghaziabad, and Chandigarh (verified by 6-digit PIN code in the bag drawer and at checkout). Delivery is free ${isPrebooking ? 'on orders' : 'on prepaid orders'} above ${freeThreshold}, and ${flatFee} flat at or below ${freeThreshold}.`,
        },
        {
          q: 'How do I track my order without an email account?',
          a: 'Save the tracking link shown on your order confirmation page, or visit our Track Order page and enter your order number along with the 10-digit mobile number used at checkout. Delivery status updates and assigned delivery details appear there when available.',
        },
        {
          q: 'What is your return and refund policy?',
          a: isPrebooking
            ? 'Because no payment is taken during pre-booking, you can cancel before confirmation with zero charge. For hygiene reasons, opened or used personal care products are generally non-returnable once delivered unless damaged, defective, or incorrectly fulfilled.'
            : 'Because these are personal care items, opened or used products are generally non-returnable unless damaged in delivery, defective, or incorrectly fulfilled. Approved refunds and out-of-stock refunds are issued back to the original prepaid payment method via secure online payment.',
        },
      ],
    },
  ];

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: groups.flatMap((group) =>
      group.items.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    ),
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <div className="mb-5">
        <Breadcrumbs
          items={[
            { name: 'Home', href: '/' },
            { name: 'FAQ', href: '/faq' },
          ]}
        />
      </div>
      <p className="inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
        Help Centre
      </p>
      <h1 className="mt-3 font-display text-4xl font-extrabold text-[#0B0B0F] sm:text-5xl">
        Frequently Asked Questions
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#0B0B0F]/75 sm:text-base">
        {isPrebooking
          ? 'Plain answers about potassium alum, daily care, safe use, pre-bookings, and delivery.'
          : 'Plain answers about potassium alum, daily care, safe use, prepaid orders, and delivery.'}
      </p>

      <div className="mt-8 grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { src: ALL_PRODUCT_PHOTOS.rollOnAloe, label: 'Roll-On Sticks', href: '/products/crystal-roll-on-stick' },
          { src: ALL_PRODUCT_PHOTOS.bodyDeoBarPack3, label: 'Body Deo Bar', href: '/products/alum-body-deo-bar' },
          { src: ALL_PRODUCT_PHOTOS.sprayDeoPack2, label: 'Spray Deo', href: '/products/alum-spray-deo' },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group overflow-hidden rounded-2xl border border-black/15 bg-white"
          >
            <div
              className="relative aspect-square overflow-hidden"
              style={{ backgroundColor: getProductFrameBg(item.src) }}
            >
              <Image
                src={item.src}
                alt={`Alumist ${item.label}`}
                fill
                sizes="(max-width: 640px) 30vw, 220px"
                className="object-contain object-center transition-transform duration-300 [@media(hover:hover)]:group-hover:scale-[1.03]"
              />
            </div>
            <p className="px-2 py-2 text-center text-[11px] font-extrabold text-[#0B0B0F]">
              {item.label}
            </p>
          </Link>
        ))}
      </div>

      <div className="mt-10 space-y-10">
        {groups.map((group) => (
          <section key={group.heading}>
            <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
              {group.heading}
            </h2>
            <div className="mt-4 divide-y divide-black/10 rounded-[2rem] border-2 border-[#0B0B0F] bg-white px-5 sm:px-7">
              {group.items.map((item) => (
                <details key={item.q} className="group py-4">
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-left text-base font-extrabold text-[#0B0B0F]">
                    <span>{item.q}</span>
                    <ChevronDown className="h-5 w-5 shrink-0 transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-[#0B0B0F]/80">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-12 rounded-3xl bg-[#0B0B0F] p-6 text-white sm:p-8">
        <p className="font-display text-2xl font-extrabold">Still have a question?</p>
        <p className="mt-2 text-sm text-white/75">
          Check your order status anytime or visit our Contact &amp; Grievance page for support
          details.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/track-order"
            className="inline-flex min-h-[44px] items-center rounded-full bg-[#B6F000] px-5 text-xs font-extrabold uppercase tracking-[0.1em] text-[#0B0B0F]"
          >
            Track Order
          </Link>
          <Link
            href="/contact"
            className="inline-flex min-h-[44px] items-center rounded-full border border-white/30 px-5 text-xs font-extrabold uppercase tracking-[0.1em] text-white hover:bg-white hover:text-[#0B0B0F]"
          >
            Contact &amp; Grievance
          </Link>
        </div>
      </div>
    </div>
  );
}
