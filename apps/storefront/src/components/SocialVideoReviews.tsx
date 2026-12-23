'use client';

import { useState } from 'react';
import { ExternalLink, Play, Video } from 'lucide-react';
import {
  parseSocialVideoUrl,
  type SocialVideoItem,
} from '@/lib/social-videos';

function PlatformBadge({ platform, onLight }: { platform: SocialVideoItem['platform']; onLight: boolean }) {
  const label = platform === 'instagram_reel' ? 'IG Reel' : 'YT Short';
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
 * Click-to-play vertical 9:16 Reels & YouTube Shorts strip.
 * Zero iframes load on initial paint (protects mobile speed & LCP).
 */
export function SocialVideoReviews({ videos }: { videos: SocialVideoItem[] }) {
  const [activeId, setActiveId] = useState<string | null>(null);

  if (videos.length === 0) return null;

  return (
    <div className="mt-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]/70">
          Reels &amp; YouTube Shorts
        </p>
        <p className="text-[11px] font-medium text-[#0B0B0F]/55">
          Swipe on mobile · Tap play to load video
        </p>
      </div>

      <div
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:pb-0"
        style={{ scrollbarWidth: 'thin' }}
      >
        {videos.map((item) => {
          const parsed = parseSocialVideoUrl(item.url);
          const isPlaying = activeId === item.id && parsed !== null;
          const isLightAccent = item.accentText === '#0B0B0F';

          return (
            <article
              key={item.id}
              className="relative flex aspect-[9/16] w-[72vw] max-w-[270px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[2rem] shadow-md lg:w-auto lg:max-w-none"
              style={{ backgroundColor: item.accentBg, color: item.accentText }}
            >
              {isPlaying && parsed ? (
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

                  {/* Top bar */}
                  <div className="relative z-10 flex items-center justify-between gap-2 p-4">
                    <PlatformBadge
                      platform={item.platform}
                      onLight={parsed?.thumbnailUrl ? false : isLightAccent}
                    />
                    {item.isPlaceholder && (
                      <span className="rounded-full bg-[#B6F000] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#0B0B0F]">
                        Placeholder
                      </span>
                    )}
                  </div>

                  {/* Center play control */}
                  <div className="relative z-10 flex flex-1 items-center justify-center px-4">
                    {parsed ? (
                      <button
                        type="button"
                        onClick={() => setActiveId(item.id)}
                        aria-label={`Play ${item.platform === 'instagram_reel' ? 'Instagram Reel' : 'YouTube Short'}: ${item.caption}`}
                        className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#B6F000] text-[#0B0B0F] shadow-xl transition-transform active:scale-95 [@media(hover:hover)]:hover:scale-105"
                      >
                        <Play className="ml-1 h-7 w-7 fill-current" />
                      </button>
                    ) : (
                      <div
                        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-5 text-center ${
                          isLightAccent
                            ? 'border-[#0B0B0F]/35 bg-[#0B0B0F]/5'
                            : 'border-white/40 bg-white/10'
                        }`}
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#B6F000] text-[#0B0B0F]">
                          <Play className="ml-0.5 h-5 w-5 fill-current" />
                        </div>
                        <p className="mt-3 text-[11px] font-extrabold uppercase tracking-[0.1em]">
                          Add Video URL
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Bottom caption */}
                  <div
                    className={`relative z-10 p-4 pt-2 ${
                      parsed?.thumbnailUrl ? 'text-white' : ''
                    }`}
                  >
                    <p className="text-xs font-extrabold tracking-[0.04em] opacity-90">
                      {item.creatorHandle}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs font-medium leading-snug opacity-90">
                      {item.caption}
                    </p>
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
    </div>
  );
}
