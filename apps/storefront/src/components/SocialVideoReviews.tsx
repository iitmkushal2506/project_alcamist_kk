'use client';

import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Play, Video } from 'lucide-react';
import {
  parseSocialVideoUrl,
  type SocialVideoItem,
} from '@/lib/social-videos';

function PlatformBadge({
  platform,
  onLight,
}: {
  platform: SocialVideoItem['platform'];
  onLight: boolean;
}) {
  const label =
    platform === 'instagram_reel'
      ? 'IG Reel'
      : platform === 'youtube_short'
        ? 'YT Short'
        : 'Video';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] ${
        onLight ? 'bg-[#0B0B0F] text-white' : 'bg-white text-[#0B0B0F]'
      }`}
    >
      <Video className="h-3 w-3" />
      {label}
    </span>
  );
}

/**
 * Independent click-to-play carousel for Instagram Reels, YouTube Shorts,
 * and admin-uploaded vertical videos. Zero iframes or heavy video bytes load
 * on initial paint; stops off-screen playback when navigating.
 */
export function SocialVideoReviews({ videos }: { videos: SocialVideoItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const playableVideos = videos.filter((v) =>
    v.sourceType === 'upload'
      ? Boolean(v.videoSrc?.trim())
      : parseSocialVideoUrl(v.url) !== null,
  );
  if (playableVideos.length === 0) return null;

  const scrollToSlide = (nextIdx: number) => {
    const wrapped = (nextIdx + playableVideos.length) % playableVideos.length;
    setCurrentIndex(wrapped);
    setActiveVideoId(null);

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
    <div className="mt-8" role="region" aria-roledescription="carousel" aria-label="Reels and YouTube Shorts">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
            Reels &amp; YouTube Shorts
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-[#0B0B0F]/60">
            Video {currentIndex + 1} of {playableVideos.length} · Tap play to load
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollToSlide(currentIndex - 1)}
            aria-label="Previous video"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#0B0B0F] bg-white text-[#0B0B0F] transition-colors active:scale-95 [@media(hover:hover)]:hover:bg-[#0B0B0F] [@media(hover:hover)]:hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollToSlide(currentIndex + 1)}
            aria-label="Next video"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#0B0B0F] bg-white text-[#0B0B0F] transition-colors active:scale-95 [@media(hover:hover)]:hover:bg-[#0B0B0F] [@media(hover:hover)]:hover:text-white"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-3 sm:mx-0 sm:px-0"
        style={{ scrollbarWidth: 'none' }}
      >
        {playableVideos.map((item, idx) => {
          const isUpload = item.sourceType === 'upload' && Boolean(item.videoSrc);
          const parsed = isUpload ? null : parseSocialVideoUrl(item.url);
          const isPlaying = activeVideoId === item.id && (isUpload || parsed !== null);
          const isLightAccent = item.accentText === '#0B0B0F';
          const accessibleKind =
            item.platform === 'instagram_reel'
              ? 'Instagram Reel'
              : item.platform === 'youtube_short'
                ? 'YouTube Short'
                : 'Video';

          return (
            <article
              key={item.id}
              aria-roledescription="slide"
              aria-label={`${idx + 1} of ${playableVideos.length}`}
              className="relative flex aspect-[9/16] w-[74vw] max-w-[270px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[2rem] shadow-md sm:w-[250px] lg:w-[calc((100%-2rem)/3)] lg:max-w-[300px]"
              style={{ backgroundColor: item.accentBg, color: item.accentText }}
            >
              {isPlaying && isUpload && item.videoSrc ? (
                <video
                  src={item.videoSrc}
                  controls
                  autoPlay
                  playsInline
                  preload="metadata"
                  className="h-full w-full bg-black object-cover"
                  aria-label={item.caption || 'Customer video'}
                />
              ) : isPlaying && parsed ? (
                <iframe
                  src={parsed.embedUrl}
                  title={item.caption}
                  className="h-full w-full border-0 bg-black"
                  allow="autoplay; encrypted-media; picture-in-picture; web-share"
                  allowFullScreen
                  loading="lazy"
                />
              ) : (
                <>
                  {parsed?.thumbnailUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={parsed.thumbnailUrl}
                      alt={item.caption}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  )}
                  {parsed?.thumbnailUrl && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/35"
                    />
                  )}

                  <div className="relative z-10 flex items-center justify-between gap-2 p-4">
                    <PlatformBadge
                      platform={item.platform}
                      onLight={parsed?.thumbnailUrl ? false : isLightAccent}
                    />
                  </div>

                  <div className="relative z-10 flex flex-1 items-center justify-center px-4">
                    <button
                      type="button"
                      onClick={() => setActiveVideoId(item.id)}
                      aria-label={`Play ${accessibleKind}: ${item.caption || item.creatorHandle || 'video'}`}
                      className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#B6F000] text-[#0B0B0F] shadow-xl transition-transform active:scale-95 [@media(hover:hover)]:hover:scale-105"
                    >
                      <Play className="ml-1 h-7 w-7 fill-current" />
                    </button>
                  </div>

                  <div className={`relative z-10 p-4 pt-2 ${parsed?.thumbnailUrl ? 'text-white' : ''}`}>
                    {item.creatorHandle && (
                      <p className="text-xs font-extrabold tracking-[0.04em] opacity-90">
                        {item.creatorHandle}
                      </p>
                    )}
                    {item.caption && (
                      <p className="mt-1 line-clamp-2 text-xs font-medium leading-snug opacity-90">
                        {item.caption}
                      </p>
                    )}
                    {parsed && (
                      <a
                        href={parsed.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex min-h-[36px] items-center gap-1 text-[11px] font-extrabold underline opacity-90 hover:opacity-100"
                      >
                        Open on {item.platform === 'instagram_reel' ? 'Instagram' : 'YouTube'}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>

      {/* Dot indicators */}
      <div className="mt-2 flex items-center justify-center gap-1.5">
        {playableVideos.map((v, idx) => (
          <button
            key={v.id}
            type="button"
            onClick={() => scrollToSlide(idx)}
            aria-label={`Go to video ${idx + 1}`}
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
