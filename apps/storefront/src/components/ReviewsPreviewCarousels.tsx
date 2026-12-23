'use client';

import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Star, Video } from 'lucide-react';

const PREVIEW_VIDEO_FRAMES = [
  { id: 'reel-1', badge: 'IG Reel', bg: '#00875A', text: '#FFFFFF' as const },
  { id: 'short-1', badge: 'YT Short', bg: '#FF8A00', text: '#0B0B0F' as const },
  { id: 'reel-2', badge: 'IG Reel', bg: '#1F5BFF', text: '#FFFFFF' as const },
  { id: 'short-2', badge: 'YT Short', bg: '#6B2BD9', text: '#FFFFFF' as const },
];

const PREVIEW_REVIEW_FRAMES = [
  { id: 'rev-1' },
  { id: 'rev-2' },
  { id: 'rev-3' },
  { id: 'rev-4' },
];

/**
 * Pure visual layout preview carousels for Reels/Shorts and Written Reviews.
 * Renders zero fabricated names, quotes, handles, or ratings.
 */
export function PreviewReelsCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const scrollToSlide = (nextIdx: number) => {
    const wrapped = (nextIdx + PREVIEW_VIDEO_FRAMES.length) % PREVIEW_VIDEO_FRAMES.length;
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

  return (
    <div
      className="mt-8"
      role="region"
      aria-roledescription="carousel"
      aria-label="Reels and YouTube Shorts layout preview"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
            Reels &amp; YouTube Shorts
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-[#0B0B0F]/60">
            Layout preview · Frame {currentIndex + 1} of {PREVIEW_VIDEO_FRAMES.length}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollToSlide(currentIndex - 1)}
            aria-label="Previous video frame"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#0B0B0F] bg-white text-[#0B0B0F] transition-colors active:scale-95 [@media(hover:hover)]:hover:bg-[#0B0B0F] [@media(hover:hover)]:hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollToSlide(currentIndex + 1)}
            aria-label="Next video frame"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#0B0B0F] bg-white text-[#0B0B0F] transition-colors active:scale-95 [@media(hover:hover)]:hover:bg-[#0B0B0F] [@media(hover:hover)]:hover:text-white"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-3 sm:mx-0 sm:px-0"
        style={{ scrollbarWidth: 'none' }}
      >
        {PREVIEW_VIDEO_FRAMES.map((frame, idx) => {
          const isLight = frame.text === '#0B0B0F';
          return (
            <article
              key={frame.id}
              aria-roledescription="slide"
              aria-label={`Preview frame ${idx + 1} of ${PREVIEW_VIDEO_FRAMES.length}`}
              className="relative flex aspect-[9/16] w-[74vw] max-w-[270px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[2rem] p-4 shadow-md sm:w-[250px] lg:w-[calc((100%-3rem)/4)] lg:max-w-[300px]"
              style={{ backgroundColor: frame.bg, color: frame.text }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] ${
                    isLight ? 'bg-[#0B0B0F] text-white' : 'bg-white text-[#0B0B0F]'
                  }`}
                >
                  <Video className="h-3 w-3" />
                  {frame.badge}
                </span>
                <span className="rounded-full bg-[#B6F000] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#0B0B0F]">
                  Preview
                </span>
              </div>

              <div
                className={`flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed my-4 ${
                  isLight ? 'border-[#0B0B0F]/30 bg-[#0B0B0F]/5' : 'border-white/35 bg-white/10'
                }`}
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#B6F000] text-[#0B0B0F] shadow-md">
                  <Play className="ml-0.5 h-6 w-6 fill-current" />
                </div>
              </div>

              <div className="space-y-2">
                <div
                  className={`h-2.5 w-24 rounded-full ${isLight ? 'bg-[#0B0B0F]/20' : 'bg-white/30'}`}
                />
                <div
                  className={`h-2 w-full rounded-full ${isLight ? 'bg-[#0B0B0F]/15' : 'bg-white/20'}`}
                />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function PreviewWrittenReviewsCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const scrollToSlide = (nextIdx: number) => {
    const wrapped = (nextIdx + PREVIEW_REVIEW_FRAMES.length) % PREVIEW_REVIEW_FRAMES.length;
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

  return (
    <div
      className="mt-12 border-t border-black/10 pt-10"
      role="region"
      aria-roledescription="carousel"
      aria-label="Written customer reviews layout preview"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
            Customer Reviews
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-[#0B0B0F]/60">
            Layout preview · Frame {currentIndex + 1} of {PREVIEW_REVIEW_FRAMES.length}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollToSlide(currentIndex - 1)}
            aria-label="Previous review frame"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#0B0B0F] bg-white text-[#0B0B0F] transition-colors active:scale-95 [@media(hover:hover)]:hover:bg-[#0B0B0F] [@media(hover:hover)]:hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollToSlide(currentIndex + 1)}
            aria-label="Next review frame"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#0B0B0F] bg-white text-[#0B0B0F] transition-colors active:scale-95 [@media(hover:hover)]:hover:bg-[#0B0B0F] [@media(hover:hover)]:hover:text-white"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-4 pb-3 sm:mx-0 sm:px-0"
        style={{ scrollbarWidth: 'none' }}
      >
        {PREVIEW_REVIEW_FRAMES.map((frame, idx) => (
          <article
            key={frame.id}
            aria-roledescription="slide"
            aria-label={`Preview review frame ${idx + 1} of ${PREVIEW_REVIEW_FRAMES.length}`}
            className="flex min-h-[190px] w-[84vw] max-w-[380px] shrink-0 snap-start flex-col justify-between rounded-[2rem] border-2 border-dashed border-[#0B0B0F]/30 bg-white p-6 sm:w-[340px] lg:w-[calc((100%-2.5rem)/3)] lg:max-w-none"
          >
            <div className="flex items-center justify-between">
              <div className="flex gap-1 text-[#0B0B0F]/20" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4" />
                ))}
              </div>
              <span className="rounded-full bg-[#B6F000] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#0B0B0F]">
                Preview
              </span>
            </div>

            <div className="my-5 space-y-2.5" aria-hidden="true">
              <div className="h-2.5 w-full rounded-full bg-[#0B0B0F]/10" />
              <div className="h-2.5 w-11/12 rounded-full bg-[#0B0B0F]/10" />
              <div className="h-2.5 w-3/4 rounded-full bg-[#0B0B0F]/10" />
            </div>

            <div className="h-2.5 w-28 rounded-full bg-[#0B0B0F]/15" aria-hidden="true" />
          </article>
        ))}
      </div>
    </div>
  );
}
