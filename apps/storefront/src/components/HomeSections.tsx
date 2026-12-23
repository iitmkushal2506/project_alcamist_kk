import Link from 'next/link';
import { ArrowRight, BookOpen, Star } from 'lucide-react';
import type { ArticleRow, ReviewRow } from '@alcamist/shared';
import { SOCIAL_REVIEW_VIDEOS } from '@/lib/social-videos';
import { ScrollReveal } from './ScrollReveal';
import { SocialVideoReviews } from './SocialVideoReviews';

const JOURNEY_STEPS = [
  {
    day: 'Day 1',
    bg: '#1F5BFF',
    text: '#FFFFFF',
    title: 'First glide',
    body: '[PLACEHOLDER] Dampen the crystal dome and apply to clean skin after showering. Confirm final patch-test guidance before launch.',
  },
  {
    day: 'Day 7',
    bg: '#00875A',
    text: '#FFFFFF',
    title: 'Keep it crisp',
    body: '[PLACEHOLDER] Rinse and pat dry between mornings. Note how your routine fits daily commutes.',
  },
  {
    day: 'Day 14',
    bg: '#FF8A00',
    text: '#0B0B0F',
    title: 'Swap your colour',
    body: '[PLACEHOLDER] Rotate between Natural, Aloe Vera, Turmeric, or Charcoal depending on mood and weather.',
  },
  {
    day: 'Day 21',
    bg: '#6B2BD9',
    text: '#FFFFFF',
    title: 'Locked-in habit',
    body: '[PLACEHOLDER] Pair with Body Deo Bar Pack of 3 and Mouth Paste Pack of 2. No unverified efficacy claims.',
  },
];

/**
 * Pure Server Component — ships ZERO client JavaScript for all lower editorial sections.
 */
export function TrustEditorialSections({
  reviews,
  articles,
}: {
  reviews: ReviewRow[];
  articles: ArticleRow[];
}) {
  return (
    <>
      {/* Day 1–21 Journey */}
      <section id="journey" className="bg-[#0B0B0F] py-16 text-white sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
              Day 1–21 Journey · Placeholder Copy
            </p>
            <h2 className="mt-3 font-display text-4xl font-extrabold tracking-[-0.03em] sm:text-6xl">
              Three weeks with phitkari.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
              Draft routine timeline showing how ALUMIST fits everyday mornings. Any product claims
              stay marked for verification.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {JOURNEY_STEPS.map((step, idx) => (
              <ScrollReveal key={step.day} delayMs={idx * 70}>
                <div
                  className="flex h-full flex-col rounded-[2rem] p-6 transition-transform duration-300 active:scale-[0.98] [@media(hover:hover)]:hover:-translate-y-1.5"
                  style={{ backgroundColor: step.bg, color: step.text }}
                >
                  <span className="font-display text-4xl font-extrabold tracking-[-0.03em]">
                    {step.day}
                  </span>
                  <h3 className="mt-4 text-lg font-extrabold">{step.title}</h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed opacity-90">{step.body}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Founder Story */}
      <section className="bg-[#FF4D5A] py-16 text-[#0B0B0F] sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="inline-flex rounded-full bg-[#0B0B0F] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-white">
              Founder Story · Placeholder
            </p>
            <h2 className="mt-4 font-display text-4xl font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-6xl">
              Old-school mineral. Loud new energy.
            </h2>
            <p className="mt-4 max-w-2xl text-base font-medium leading-relaxed text-[#0B0B0F]/85">
              [PLACEHOLDER FOUNDER STORY] Share why you started ALUMIST, how your alum is sourced
              in India, and what sets your formula apart. Replace this block with verified brand
              copy before launch.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-[2rem] bg-[#0B0B0F] p-7 text-white">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#B6F000]">
                Press Slots · Placeholder Only
              </p>
              <div className="mt-5 grid grid-cols-2 gap-3 text-center">
                {['SLOT 01', 'SLOT 02', 'SLOT 03', 'SLOT 04'].map((slot) => (
                  <div
                    key={slot}
                    className="rounded-2xl border border-white/20 px-3 py-4 text-xs font-extrabold tracking-[0.16em] text-white/75"
                  >
                    {slot}
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs text-white/60">
                No fabricated press logos. Add coverage only after verified publication.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex rounded-full bg-[#00C2B8] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
                Reviews · Labelled Placeholders
              </p>
              <h2 className="mt-3 font-display text-4xl font-extrabold tracking-[-0.03em] text-[#0B0B0F] sm:text-5xl">
                Real feedback lives here.
              </h2>
            </div>
            <span className="text-xs font-semibold text-[#0B0B0F]/60">
              Replace placeholders via Admin → Reviews &amp; social-videos.ts
            </span>
          </div>

          <SocialVideoReviews videos={SOCIAL_REVIEW_VIDEOS} />

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {reviews.slice(0, 3).map((review, idx) => (
              <ScrollReveal key={review.id} delayMs={idx * 70} className="flex">
                <article className="flex w-full flex-col rounded-[2rem] border-2 border-[#0B0B0F] bg-white p-6">
                <div className="flex items-center justify-between">
                  <div className="flex gap-0.5 text-[#0B0B0F]" aria-label={`${review.rating} stars`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${i < review.rating ? 'fill-current' : 'opacity-25'}`}
                      />
                    ))}
                  </div>
                  {review.is_placeholder && (
                    <span className="rounded-full bg-[#B6F000] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#0B0B0F]">
                      Placeholder
                    </span>
                  )}
                </div>
                <p className="mt-4 flex-1 text-sm font-medium leading-relaxed text-[#0B0B0F]/85">
                  &ldquo;{review.body}&rdquo;
                </p>
                <p className="mt-4 text-xs font-extrabold uppercase tracking-[0.08em] text-[#0B0B0F]/65">
                  {review.author_name}
                  {review.author_city ? ` · ${review.author_city}` : ''}
                </p>
              </article>
              </ScrollReveal>
            ))}
          </div>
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
              All Guides <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {articles.slice(0, 2).map((article, idx) => (
              <Link
                key={article.id}
                href={`/guides/${article.slug}`}
                className="group flex flex-col justify-between rounded-[2rem] p-6 transition-transform duration-300 [@media(hover:hover)]:hover:-translate-y-1 sm:p-7"
                style={{
                  backgroundColor: idx === 0 ? '#1F5BFF' : '#00C2B8',
                  color: idx === 0 ? '#FFFFFF' : '#0B0B0F',
                }}
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] opacity-85">
                    <BookOpen className="h-4 w-4" />
                    <span>{article.category}</span>
                    <span>·</span>
                    <span>{article.reading_time_min} min read</span>
                    {article.is_placeholder && (
                      <span className="rounded-full bg-[#B6F000] px-2 py-0.5 text-[10px] font-extrabold text-[#0B0B0F]">
                        Draft
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 font-display text-3xl font-extrabold leading-tight">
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
