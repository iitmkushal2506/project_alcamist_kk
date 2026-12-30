import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { getLiveCheckoutMode } from '@/lib/checkout-mode';
import { getStoreSettings } from '@/lib/catalog';
import { ALL_PRODUCT_PHOTOS, getProductFrameBg } from '@/lib/product-photos';
import { canonicalUrl, getSiteUrl } from '@/lib/site-url';
import { Breadcrumbs } from '@/components/Breadcrumbs';

const siteUrl = getSiteUrl();
const ABOUT_TITLE = 'About Alumist — Honest Mineral Personal Care';
const ABOUT_DESC =
  'Discover why Alumist focuses on potassium alum (phitkari), our 12 roll-on variants, body deo bars, and spray deo built with plain, honest labeling.';
const ABOUT_OG = `${siteUrl}/images/og/og-home.jpg`;

export const metadata: Metadata = {
  title: ABOUT_TITLE,
  description: ABOUT_DESC,
  alternates: {
    canonical: canonicalUrl('/about'),
  },
  openGraph: {
    title: `${ABOUT_TITLE} | Alumist`,
    description: ABOUT_DESC,
    url: canonicalUrl('/about'),
    type: 'website',
    locale: 'en_IN',
    siteName: 'Alumist',
    images: [{ url: ABOUT_OG, width: 1200, height: 630, alt: 'About Alumist everyday potassium alum personal care' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${ABOUT_TITLE} | Alumist`,
    description: ABOUT_DESC,
    images: [{ url: ABOUT_OG, alt: 'About Alumist everyday potassium alum personal care' }],
  },
};

export const revalidate = 300;

const PRINCIPLES = [
  {
    bg: '#1F5BFF',
    text: '#FFFFFF',
    title: 'Plain chemistry, honest labels',
    body: 'Potassium alum (KAl(SO₄)₂·12H₂O) is a mineral chemical compound that naturally contains aluminium. We never call our products "chemical-free" or "aluminium-free," and we avoid fear-based marketing.',
  },
  {
    bg: '#00875A',
    text: '#FFFFFF',
    title: 'Deodorant care, not medical promises',
    body: 'Alum sits lightly on clean skin to help manage odour-causing bacteria while letting normal sweating continue. We make no cure, tan-removal, brightening, or clinical claims.',
  },
  {
    bg: '#FF8A00',
    text: '#0B0B0F',
    title: 'Built for humid Indian weather',
    body: 'Every guide, storage note, and routine step is written for real bathrooms across warm summers, coastal humidity, and monsoon seasons—so solid products stay dry and last cleanly.',
  },
  {
    bg: '#00C2B8',
    text: '#0B0B0F',
    title: 'Simple guest checkout & clear pricing',
    body: 'INR pricing, prepaid orders via secure online payment, free delivery above ₹499 (₹60 flat below), and live order tracking using only your order number and mobile number—no account wall required.',
  },
];

const LINEUP = [
  {
    name: 'Crystal Roll-On Stick',
    slug: 'crystal-roll-on-stick',
    image: ALL_PRODUCT_PHOTOS.rollOnCrystal,
    alt: 'Alumist Crystal Roll-On Stick with raw alum crystals',
    summary:
      'Solid potassium alum stone across 12 everyday variants including Crystal, Aloe Vera, Turmeric, Rose, Charcoal, Cool Mint, Lavender, Sandalwood, Coffee, Manjistha, Musk, and Palash.',
  },
  {
    name: 'Alum Body Deo Bar',
    slug: 'alum-body-deo-bar',
    image: ALL_PRODUCT_PHOTOS.bodyDeoBarPack3,
    alt: 'Alumist Alum Body Deo Bar Pack of 3 and cartons',
    summary:
      'Solid rinse-off body bar in Natural Crystal and Aloe Vera options (Single 100g or Pack of 3). Keep on a slotted draining dish away from standing water.',
  },
  {
    name: 'Alum Spray Deo',
    slug: 'alum-spray-deo',
    image: ALL_PRODUCT_PHOTOS.sprayDeoPack2,
    alt: 'Alumist Alum Spray Deo Pack of 2 bottles',
    summary:
      'Touch-free liquid potassium alum mist in a Pack of 2 (2 × 100ml) or Single 100ml bottle. Quick post-shower or bag-friendly everyday option.',
  },
];

export default async function AboutPage() {
  const [settings, checkoutMode] = await Promise.all([
    getStoreSettings(),
    getLiveCheckoutMode(),
  ]);
  const isPrebooking = checkoutMode === 'prebooking';
  const hasSellerName = settings.seller_legal_name.trim().length > 0;
  const hasSellerAddress = settings.seller_address.trim().length > 0;

  const principles = PRINCIPLES.map((item) =>
    item.title === 'Simple guest checkout & clear pricing'
      ? {
          ...item,
          body: isPrebooking
            ? "INR pricing, pre-booking with no payment taken now (we'll contact you by phone or WhatsApp to confirm), free delivery above ₹499 (₹60 flat below), and live order tracking using only your order number and mobile number—no account wall required."
            : item.body,
        }
      : item,
  );

  return (
    <div className="bg-white text-[#0B0B0F]">
      {/* Hero */}
      <section className="bg-[#FF4D5A] py-14 text-[#0B0B0F] sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="mb-5">
            <Breadcrumbs
              tone="dark"
              items={[
                { name: 'Home', href: '/' },
                { name: 'About Alumist', href: '/about' },
              ]}
            />
          </div>
          <p className="inline-flex rounded-full bg-[#0B0B0F] px-3.5 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-white">
            About Alumist
          </p>
          <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-6xl">
            Old-school mineral. Honest everyday care.
          </h1>
          <p className="mt-4 max-w-2xl text-base font-medium leading-relaxed text-[#0B0B0F]/85 sm:text-lg">
            Alumist started with a straightforward observation: <em>phitkari</em> (potassium alum)
            has been part of households for generations, yet online personal care still
            buries it under noisy buzzwords and exaggerated claims. We built a focused three-product
            lineup around clear usage, honest chemistry, and practical everyday habits.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-16 px-4 py-14 sm:px-6 sm:py-20">
        {/* Why Alum */}
        <section className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]/60">
              Why Potassium Alum
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
              A familiar mineral salt, explained plainly.
            </h2>
          </div>
          <div className="space-y-4 text-sm leading-relaxed text-[#0B0B0F]/85 sm:text-base lg:col-span-7">
            <p>
              Potassium alum (<em>phitkari</em>) is a translucent crystalline double salt—potassium
              aluminium sulfate dodecahydrate. For decades, it has sat inside bathroom
              cabinets and barber kits as a simple astringent and surface salt.
            </p>
            <p>
              When used as a deodorant on clean skin, dissolved potassium alum leaves a very thin,
              mildly acidic salt layer strictly on the outer skin surface. That helps keep
              odour-causing bacteria in check without plugging sweat ducts, leaving heavy wax layers,
              or overpowering your clothing with thick perfume.
            </p>
            <p>
              It is not magic, not medicine, and not right for freshly shaved or broken skin. Good
              care means patch testing first, keeping solid products dry between uses, and stopping
              immediately if irritation ever shows up.
            </p>
          </div>
        </section>

        {/* Principles Grid */}
        <section>
          <p className="inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
            What We Stand For
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
            Four ground rules behind every product page.
          </h2>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {principles.map((item) => (
              <div
                key={item.title}
                className="rounded-[2rem] p-6 sm:p-7"
                style={{ backgroundColor: item.bg, color: item.text }}
              >
                <CheckCircle2 className="h-6 w-6 opacity-90" />
                <h3 className="mt-3 font-display text-2xl font-extrabold leading-tight">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm font-medium leading-relaxed opacity-90">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* The Lineup */}
        <section>
          <h2 className="font-display text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">
            Three focused formats.
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {LINEUP.map((product) => (
              <Link
                key={product.slug}
                href={`/products/${product.slug}`}
                className="group flex flex-col justify-between overflow-hidden rounded-3xl border-2 border-[#0B0B0F] transition-transform duration-200 hover:-translate-y-1"
              >
                <div>
                  <div
                    className="relative aspect-square w-full overflow-hidden border-b border-black/10"
                    style={{ backgroundColor: getProductFrameBg(product.image) }}
                  >
                    <Image
                      src={product.image}
                      alt={product.alt}
                      fill
                      sizes="(max-width: 768px) 92vw, 320px"
                      className="object-contain object-center transition-transform duration-500 [@media(hover:hover)]:group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-6 pb-2">
                    <h3 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
                      {product.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#0B0B0F]/75">
                      {product.summary}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-6 pb-6 pt-3 text-xs font-extrabold uppercase tracking-[0.12em] text-[#0B0B0F]">
                  View Product <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Business / Origin Block */}
        <section className="rounded-[2rem] bg-[#0B0B0F] p-7 text-white sm:p-10">
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#B6F000]">
            Origin &amp; Contact
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">
            Made in India, built for everyday routines.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
            All Alumist products carry <strong>Country of Origin: {settings.country_of_origin_default}</strong>.
            {hasSellerName && (
              <>
                {' '}
                Sold by <strong>{settings.seller_legal_name}</strong>
                {hasSellerAddress ? ` (${settings.seller_address})` : ''}.
              </>
            )}{' '}
            For support or grievance queries, visit our Contact &amp; Grievance page.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/routine"
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full bg-[#B6F000] px-6 text-xs font-extrabold uppercase tracking-[0.1em] text-[#0B0B0F]"
            >
              Day 1–21 Routine <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-[46px] items-center rounded-full border border-white/30 px-6 text-xs font-extrabold uppercase tracking-[0.1em] text-white hover:bg-white hover:text-[#0B0B0F]"
            >
              Contact &amp; Grievance
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
