'use client';

import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import type { ReviewRow } from '@alcamist/shared';

/**
 * Independent carousel for written customer reviews.
 * Keeps separate slide state & controls from the Reels/Shorts carousel.
 */
export function WrittenReviewsCarousel({ reviews }: { reviews: ReviewRow[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  if (reviews.length === 0) {
    return (
      <p className="mt-10 rounded-3xl border-2 border-dashed border-black/15 p-6 text-center text-sm font-medium text-[#0B0B0F]/65">
        No approved written reviews yet.
      </p>
    );
  }

  const scrollToSlide = (nextIdx: number) => {
    const wrapped = (nextIdx + reviews.length) % reviews.length;
    setCurrentIndex(wrapped);

    const track = trackRef.current;
    const card = track?.children[wrapped] as HTMLElement | undefined;
    if (track && card) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollTo({
        left: card.offsetLeft - track.offsetLeft,
        behavior: reduced ? 'auto' : 'smooth',
      });
    }
  };

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track || track.children.length === 0) return;
    let closestIdx = 0;
    let minDist = Number.POSITIVE_INFINITY;
    const scrollPos = track.scrollLeft;

    for (let i = 0; i < track.children.length; i++) {
      const child = track.children[i] as HTMLElement;
      const dist = Math.abs(child.offsetLeft - track.offsetLeft - scrollPos);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = i;
      }
    }
    setCurrentIndex(closestIdx);
  };

  return (
    <div
      className="mt-12 border-t border-black/10 pt-10"
      role="region"
      aria-roledescription="carousel"
      aria-label="Customer written reviews"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
            Written Reviews
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-[#0B0B0F]/60">
            Review {currentIndex + 1} of {reviews.length} · Approved feedback
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollToSlide(currentIndex - 1)}
            aria-label="Previous review"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#0B0B0F] bg-white text-[#0B0B0F] transition-colors active:scale-95 [@media(hover:hover)]:hover:bg-[#0B0B0F] [@media(hover:hover)]:hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollToSlide(currentIndex + 1)}
            aria-label="Next review"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#0B0B0F] bg-white text-[#0B0B0F] transition-colors active:scale-95 [@media(hover:hover)]:hover:bg-[#0B0B0F] [@media(hover:hover)]:hover:text-white"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-4 pb-3 sm:mx-0 sm:px-0"
        style={{ scrollbarWidth: 'none' }}
      >
        {reviews.map((review, idx) => (
          <article
            key={review.id}
            aria-roledescription="slide"
            aria-label={`${idx + 1} of ${reviews.length}`}
            className="flex w-[84vw] max-w-[380px] shrink-0 snap-start flex-col rounded-[2rem] border-2 border-[#0B0B0F] bg-white p-6 sm:w-[340px] lg:w-[calc((100%-2.5rem)/3)] lg:max-w-none"
          >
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
        ))}
      </div>

      {/* Dot indicators */}
      <div className="mt-2 flex items-center justify-center gap-1.5">
        {reviews.map((r, idx) => (
          <button
            key={r.id}
            type="button"
            onClick={() => scrollToSlide(idx)}
            aria-label={`Go to review ${idx + 1}`}
            aria-current={idx === currentIndex}
            className="inline-flex h-8 w-8 items-center justify-center"
          >
            <span
              className={`block h-2.5 rounded-full transition-all ${
                idx === currentIndex ? 'w-6 bg-[#0B0B0F]' : 'w-2.5 bg-[#0B0B0F]/25'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
