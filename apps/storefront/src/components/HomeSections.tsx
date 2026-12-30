import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BookOpen, ChevronDown, ShieldCheck, Truck } from 'lucide-react';
import type { ArticleRow, CheckoutMode, ReviewRow } from '@alcamist/shared';
import { formatInr } from '@alcamist/shared/money';
import { parseSocialVideoUrl, SOCIAL_REVIEW_VIDEOS, type SocialVideoItem } from '@/lib/social-videos';
import { LineupPosterShowcase } from './LineupPosterShowcase';
import { ScrollReveal } from './ScrollReveal';
import { SocialVideoReviews } from './SocialVideoReviews';
import { WrittenReviewsCarousel } from './WrittenReviewsCarousel';

/** Set to `true` only when the user asks to unhide the Lineup Poster section below Reels & Feedback. */
const SHOW_LINEUP_POSTER_SECTION = false;

const JOURNEY_STEPS = [
  {
    day: 'Day 1',
    bg: '#1F5BFF',
    text: '#FFFFFF',
    image: '/images/routine/day-01.webp',
    alt: 'Inner forearm beside an unbranded matte white crystal alum stick for patch testing',
    title: 'Patch test, then first glide',
    body: 'Patch test on the inner forearm or elbow crease twice daily for 7 to 10 days before regular underarm use. Once clear, lightly dampen the crystal tip after showering and glide gently over clean skin—never scrub or apply on freshly shaved skin.',
  },
  {
    day: 'Day 7',
    bg: '#00875A',
    text: '#FFFFFF',
    image: '/images/routine/day-07.webp',
    alt: 'Crystal alum roll-on stick uncapped next to a clean white cotton towel to air-dry',
    title: 'Rinse, dry, repeat',
    body: 'Make drying part of the habit. Rinse the crystal tip under clean water, pat it dry with a cloth or tissue, and leave it uncapped for 10 to 15 minutes if the bathroom is steamy. Expect normal perspiration—alum works on surface odour, not sweat blocking.',
  },
  {
    day: 'Day 14',
    bg: '#FF8A00',
    text: '#0B0B0F',
    image: '/images/routine/day-14.webp',
    alt: 'Solid body deo bar on a slatted wooden dish beside folded breathable cotton clothing',
    title: 'Adjust to your weather',
    body: 'Keep your active stick on a dry counter outside the shower zone. On long humid commutes, breathable cotton clothing helps keep skin comfortable. If you want to try a second variant, patch test it separately before switching.',
  },
  {
    day: 'Day 21',
    bg: '#6B2BD9',
    text: '#FFFFFF',
    image: '/images/routine/day-21.webp',
    alt: 'Minimal sunlit shelf holding roll-on stick, solid body bar on wooden dish, and spray deo bottle',
    title: 'Simple shelf, steady habit',
    body: 'Pair your crystal stick with the Body Deo Bar on a slotted draining dish and keep an Alum Spray Deo bottle ready for quick post-shower or gym bag refreshes. Keep only what you reach for daily, stored cool and dry.',
  },
];

const CORE_FAQS = [
  {
    q: 'Is potassium alum (phitkari) aluminium-free or chemical-free?',
    a: 'No. Potassium alum (KAl(SO₄)₂·12H₂O) is a naturally occurring chemical compound and a mineral salt that contains aluminium. Unlike smaller synthetic aluminium salts used in antiperspirants to plug sweat ducts, potassium alum sits lightly on the skin surface to help control odour-causing bacteria while letting you sweat naturally.',
  },
  {
    q: 'How should I patch test before daily use?',
    a: 'Apply a small amount to the inside of your forearm or bend of your elbow twice daily for 7 to 10 days using the same light pressure you plan to use regularly. Stop using immediately and wash with plain water if redness, itching, stinging, swelling, or irritation occurs.',
  },
  {
    q: 'How much does delivery cost and where do you deliver?',
    a: 'We currently deliver across Delhi, Gurgaon, Faridabad, Noida, Greater Noida, Ghaziabad, and Chandigarh (verified by PIN code in the bag drawer and at checkout). Orders are prepaid only via secure online payment (UPI, cards, and netbanking—no Cash on Delivery). Delivery is free above ₹499 and ₹60 flat below that.',
  },
  {
    q: 'How is the Alum Spray Deo different from the Crystal Roll-On Stick?',
    a: 'Both use potassium alum (phitkari) to help manage odour on clean skin without plugging sweat ducts. The Crystal Roll-On Stick is a solid mineral stone you dampen and glide on; the Alum Spray Deo is a touch-free liquid mist in a 100ml bottle (also sold as a Pack of 2) that dries quickly and travels easily in a gym or work bag.',
  },
];

const BRAND_PRINCIPLES = [
  {
    label: '01 · Plain chemistry',
    text: 'Potassium alum is a mineral salt containing aluminium. We never call it "chemical-free" or "aluminium-free."',
  },
  {
    label: '02 · Realistic expectations',
    text: 'Deodorant care helps manage odour on clean skin while letting you sweat normally—no cure or medical claims.',
  },
  {
    label: '03 · Built for humid weather',
    text: 'Practical drying and storage guidance for Indian summers, coastal humidity, and monsoon bathrooms.',
  },
];

/**
 * Pure Server Component for lower editorial sections.
 * Hides the Reviews & Reels section completely when no real reviews or videos exist yet.
 */
export function TrustEditorialSections({
  reviews,
  articles,
  socialVideos = [],
  freeShippingThresholdPaise = 49900,
  flatShippingFeePaise = 6000,
  checkoutMode = 'prebooking',
}: {
  reviews: ReviewRow[];
  articles: ArticleRow[];
  socialVideos?: SocialVideoItem[];
  freeShippingThresholdPaise?: number;
  flatShippingFeePaise?: number;
  checkoutMode?: CheckoutMode;
}) {
  const isPrebooking = checkoutMode === 'prebooking';
  const faqs = CORE_FAQS.map((item) =>
    item.q.includes('delivery cost')
      ? {
          ...item,
          a: isPrebooking
            ? `We currently deliver across Delhi, Gurgaon, Faridabad, Noida, Greater Noida, Ghaziabad, and Chandigarh (verified by PIN code in the bag drawer and at checkout). No payment is taken now—we'll contact you to confirm your pre-booking. Delivery is free above ${formatInr(freeShippingThresholdPaise)} and ${formatInr(flatShippingFeePaise)} flat below that.`
            : item.a,
        }
      : item,
  );
  const realReviews = reviews.filter((r) => !r.is_placeholder);
  const candidateVideos = socialVideos.length > 0 ? socialVideos : SOCIAL_REVIEW_VIDEOS;
  const realVideos = candidateVideos.filter((v) =>
    v.sourceType === 'upload'
      ? Boolean(v.videoSrc?.trim())
      : parseSocialVideoUrl(v.url) !== null,
  );
  const hasRealFeedback = realReviews.length > 0 || realVideos.length > 0;

  return (
    <>
      {/* Reviews & Reels — hidden until at least one real reel/video or written review exists */}
      {hasRealFeedback && (
        <section className="border-t border-black/10 bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="inline-flex rounded-full bg-[#00C2B8] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
                  Verified Feedback
                </p>
                <h2 className="mt-3 font-display text-4xl font-extrabold tracking-[-0.03em] text-[#0B0B0F] sm:text-5xl">
                  Real feedback lives here.
                </h2>
              </div>
            </div>

            {realVideos.length > 0 && <SocialVideoReviews videos={realVideos} />}

            {realReviews.length > 0 && <WrittenReviewsCarousel reviews={realReviews} />}
          </div>
        </section>
      )}

      {/* Interactive official product poster showcase — hidden until explicitly unhidden */}
      {SHOW_LINEUP_POSTER_SECTION && (
        <section className="border-t border-black/10 bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <LineupPosterShowcase />
          </div>
        </section>
      )}

      {/* Day 1–21 Journey with transformation / daily-ritual photos */}
      <section id="journey" className="bg-[#0B0B0F] py-16 text-white sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
                Day 1–21 Routine
              </p>
              <h2 className="mt-3 font-display text-4xl font-extrabold tracking-[-0.03em] sm:text-6xl">
                Three weeks with phitkari.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
                A visual, straightforward guide for introducing potassium alum sticks, keeping
                solid bars dry, and building a calm daily shelf.
              </p>
            </div>
            <Link
              href="/routine"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#B6F000] px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.1em] text-[#0B0B0F] transition-colors hover:bg-white"
            >
              Full Day 1–21 Guide <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {JOURNEY_STEPS.map((step, idx) => (
              <ScrollReveal key={step.day} delayMs={idx * 70}>
                <div
                  className="flex h-full flex-col overflow-hidden rounded-[2rem] transition-transform duration-300 active:scale-[0.98] [@media(hover:hover)]:hover:-translate-y-1.5"
                  style={{ backgroundColor: step.bg, color: step.text }}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-black/10">
                    <Image
                      src={step.image}
                      alt={step.alt}
                      fill
                      sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 [@media(hover:hover)]:hover:scale-[1.04]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <span className="font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">
                      {step.day}
                    </span>
                    <h3 className="mt-2 text-lg font-extrabold">{step.title}</h3>
                    <p className="mt-2 text-sm font-medium leading-relaxed opacity-90">
                      {step.body}
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-white/15 bg-white/5 p-5 text-sm leading-relaxed text-white/85">
            <p>
              <strong className="text-[#B6F000]">Patch-test note:</strong> Test any new stick or bar
              on a small area of your inner forearm or bend of your elbow twice daily for 7 to 10
              days before routine underarm use. Do not apply to freshly shaved, waxed, or broken
              skin.
            </p>
            <p className="mt-2 font-semibold text-white">
              Stop using immediately and rinse thoroughly with plain water if redness, itching,
              stinging, burning, or irritation occurs.
            </p>
          </div>
        </div>
      </section>

      {/* About Alumist (company info & principles only — no founder photo or personal bio) */}
      <section className="bg-[#FF4D5A] py-16 text-[#0B0B0F] sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="inline-flex rounded-full bg-[#0B0B0F] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-white">
              About Alumist
            </p>
            <h2 className="mt-4 font-display text-4xl font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-6xl">
              Old-school mineral. Honest everyday care.
            </h2>
            <p className="mt-4 max-w-2xl text-base font-medium leading-relaxed text-[#0B0B0F]/85">
              Phitkari (potassium alum) has sat inside Indian bathroom shelves for generations—quiet,
              simple, and easy to rinse clean. Alumist brings that familiar mineral salt into three
              focused formats: Crystal Roll-On Sticks, solid Body Deo Bars, and Alum Spray Deo.
            </p>
            <p className="mt-3 max-w-2xl text-base font-medium leading-relaxed text-[#0B0B0F]/85">
              We keep descriptions plain and practical: how to dampen and dry your stick, why
              storage matters in humid monsoons, when to patch test, and when to pause. No mystery
              buzzwords and no exaggerated promises.
            </p>
            <Link
              href="/about"
              className="mt-6 inline-flex min-h-[46px] items-center gap-1.5 rounded-full bg-[#0B0B0F] px-6 py-3 text-xs font-extrabold uppercase tracking-[0.1em] text-white transition-colors hover:bg-white hover:text-[#0B0B0F]"
            >
              Read About Alumist <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-[2rem] bg-[#0B0B0F] p-7 text-white">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#B6F000]">
                What We Stand For
              </p>
              <div className="mt-5 space-y-4">
                {BRAND_PRINCIPLES.map((item) => (
                  <div
                    key={item.label}
                    className="border-t border-white/15 pt-3 first:border-t-0 first:pt-0"
                  >
                    <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#B6F000]">
                      {item.label}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-white/80">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQs + Shipping & Returns Summary */}
      <section id="faq" className="bg-white py-16 text-[#0B0B0F] sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="inline-flex rounded-full bg-[#00C2B8] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
                  Common Questions
                </p>
                <h2 className="mt-3 font-display text-4xl font-extrabold tracking-[-0.03em] sm:text-5xl">
                  Plain answers first.
                </h2>
              </div>
              <Link
                href="/faq"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 border-[#0B0B0F] px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.1em] text-[#0B0B0F] transition-colors hover:bg-[#0B0B0F] hover:text-white"
              >
                All FAQs <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-7 divide-y divide-black/10 rounded-[2rem] border-2 border-[#0B0B0F] bg-white px-5 sm:px-7">
              {faqs.map((item) => (
                <details key={item.q} className="group py-5">
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-left text-base font-extrabold text-[#0B0B0F]">
                    <span>{item.q}</span>
                    <ChevronDown className="h-5 w-5 shrink-0 transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-[#0B0B0F]/80">{item.a}</p>
                </details>
              ))}
            </div>
          </div>

          <aside className="flex flex-col justify-center gap-4 lg:col-span-5">
            <div className="rounded-[2rem] bg-[#0B0B0F] p-7 text-white">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#B6F000]">
                Shipping &amp; Returns
              </p>
              <div className="mt-5 space-y-4">
                <div className="flex items-start gap-3">
                  <Truck className="mt-0.5 h-5 w-5 shrink-0 text-[#B6F000]" />
                  <div>
                    <p className="text-sm font-extrabold">
                      Free above {formatInr(freeShippingThresholdPaise)} ·{' '}
                      {formatInr(flatShippingFeePaise)} below
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/75">
                      Currently delivering in Delhi, Gurgaon, Faridabad, Noida, Greater Noida,
                      Ghaziabad, and Chandigarh. Track live updates on our{' '}
                      <Link href="/track-order" className="underline underline-offset-2 hover:text-[#B6F000]">
                        Track Order
                      </Link>{' '}
                      page using your order number and mobile number.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#B6F000]" />
                  <div>
                    <p className="text-sm font-extrabold">
                      {isPrebooking
                        ? 'Pre-booking · No payment taken now'
                        : 'Prepaid · Secure online payment'}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/75">
                      {isPrebooking
                        ? "We'll contact you by phone or WhatsApp to confirm your order. Personal care items are non-returnable once opened unless damaged or wrongly fulfilled."
                        : 'UPI, Cards & Netbanking. No Cash on Delivery. Personal care items are non-returnable once opened unless damaged in transit or wrongly fulfilled.'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                <Link
                  href="/policies/shipping"
                  className="inline-flex min-h-[44px] items-center rounded-full bg-white/10 px-4 text-xs font-extrabold uppercase tracking-[0.08em] text-white hover:bg-[#B6F000] hover:text-[#0B0B0F]"
                >
                  Shipping Policy
                </Link>
                <Link
                  href="/policies/refunds"
                  className="inline-flex min-h-[44px] items-center rounded-full bg-white/10 px-4 text-xs font-extrabold uppercase tracking-[0.08em] text-white hover:bg-[#B6F000] hover:text-[#0B0B0F]"
                >
                  Refund Policy
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Guides */}
      <section className="border-t border-black/10 bg-white py-16 text-[#0B0B0F] sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
                Care Guides
              </p>
              <h2 className="mt-3 font-display text-4xl font-extrabold tracking-[-0.03em] text-[#0B0B0F] sm:text-5xl">
                Short reads, zero fluff.
              </h2>
            </div>
            <Link
              href="/guides"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#0B0B0F] px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#B6F000] hover:text-[#0B0B0F]"
            >
              All Guides ({articles.length}) <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {articles.slice(0, 3).map((article, idx) => (
              <Link
                key={article.id}
                href={`/guides/${article.slug}`}
                className="group flex flex-col justify-between rounded-[2rem] p-6 transition-transform duration-300 [@media(hover:hover)]:hover:-translate-y-1 sm:p-7"
                style={{
                  backgroundColor: idx === 0 ? '#1F5BFF' : idx === 1 ? '#00C2B8' : '#FF8A00',
                  color: idx === 0 ? '#FFFFFF' : '#0B0B0F',
                }}
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] opacity-85">
                    <BookOpen className="h-4 w-4" />
                    <span>{article.category}</span>
                    <span>·</span>
                    <span>{article.reading_time_min} min read</span>
                  </div>
                  <h3 className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
                    {article.title}
                  </h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed opacity-90">
                    {article.excerpt}
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em]">
                  Read Guide <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
