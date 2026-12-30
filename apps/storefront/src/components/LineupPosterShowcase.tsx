'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface ShowcaseOption {
  key:
    | 'all'
    | 'crystal'
    | 'aloe'
    | 'turmeric'
    | 'rose'
    | 'charcoal'
    | 'body-bar'
    | 'body-bar-aloe'
    | 'spray-deo';
  name: string;
  bg: string;
  text: string;
  poster: string;
  alt: string;
  ing?: string;
  href?: string;
  ctaLabel?: string;
  headline: string;
  caption: string;
}

const SHOWCASE_OPTIONS: ShowcaseOption[] = [
  {
    key: 'all',
    name: 'All 5 Roll-Ons',
    bg: '#B6F000',
    text: '#0B0B0F',
    poster: '/images/alumist-lineup-poster.webp',
    alt: 'Alumist 5 Natural-Inspired Roll-On Variants: Crystal, Aloe Vera, Turmeric, Rose, and Charcoal',
    headline: 'Your daily freshness ritual.',
    caption:
      'Tap any pill below to preview each official poster — all 5 Roll-On sticks, the solid Body Deo Bar, and the touch-free Spray Deo.',
  },
  {
    key: 'crystal',
    name: 'Crystal',
    bg: '#1F5BFF',
    text: '#FFFFFF',
    poster: '/images/posters/crystal.webp',
    alt: 'Alumist Crystal Natural Roll-On Stick poster with raw alum crystals',
    ing: '/images/ingredients/crystal.webp',
    href: '/products/crystal-roll-on-stick?variant=ALC-RO-NAT-60',
    ctaLabel: 'View Crystal Roll-On',
    headline: 'Crystal Roll-On.',
    caption:
      'Simple, translucent potassium alum (phitkari) in a clean clear cap and matte white twist-up base.',
  },
  {
    key: 'aloe',
    name: 'Aloe Vera',
    bg: '#00875A',
    text: '#FFFFFF',
    poster: '/images/posters/aloe.webp',
    alt: 'Alumist Aloe Vera Natural Roll-On Stick poster with fresh aloe slices',
    ing: '/images/ingredients/aloe.webp',
    href: '/products/crystal-roll-on-stick?variant=ALC-RO-ALOE-60',
    ctaLabel: 'View Aloe Vera Roll-On',
    headline: 'Aloe Vera Roll-On.',
    caption:
      'Solid potassium alum paired with aloe vera extract in a fresh green translucent crystal dome.',
  },
  {
    key: 'turmeric',
    name: 'Turmeric',
    bg: '#FF8A00',
    text: '#0B0B0F',
    poster: '/images/posters/turmeric.webp',
    alt: 'Alumist Turmeric Natural Roll-On Stick poster with turmeric roots and powder',
    ing: '/images/ingredients/turmeric.webp',
    href: '/products/crystal-roll-on-stick?variant=ALC-RO-TUR-60',
    ctaLabel: 'View Turmeric Roll-On',
    headline: 'Turmeric Roll-On.',
    caption:
      'Everyday potassium alum stick with turmeric extract in a golden translucent crystal dome.',
  },
  {
    key: 'rose',
    name: 'Rose',
    bg: '#D61F69',
    text: '#FFFFFF',
    poster: '/images/posters/rose.webp',
    alt: 'Alumist Rose Natural Roll-On Stick poster with pink rose bloom and petals',
    ing: '/images/ingredients/rose.webp',
    href: '/products/crystal-roll-on-stick?variant=ALC-RO-ROS-60',
    ctaLabel: 'View Rose Roll-On',
    headline: 'Rose Roll-On.',
    caption:
      'Solid potassium alum stick with rose botanical notes in a pink translucent crystal dome.',
  },
  {
    key: 'charcoal',
    name: 'Charcoal',
    bg: '#6B2BD9',
    text: '#FFFFFF',
    poster: '/images/posters/charcoal.webp',
    alt: 'Alumist Charcoal Natural Roll-On Stick poster with charcoal pieces',
    ing: '/images/ingredients/charcoal.webp',
    href: '/products/crystal-roll-on-stick?variant=ALC-RO-CHA-60',
    ctaLabel: 'View Charcoal Roll-On',
    headline: 'Charcoal Roll-On.',
    caption:
      'Solid potassium alum stick with charcoal extract inside a smoked translucent cap.',
  },
  {
    key: 'body-bar',
    name: 'Deo Bar',
    bg: '#FF4D5A',
    text: '#0B0B0F',
    poster: '/images/posters/body-deo-bar.webp',
    alt: 'Alumist Natural Alum Deo Bar poster with solid bar, carton, and alum crystals',
    ing: '/images/ingredients/crystal.webp',
    href: '/products/alum-body-deo-bar',
    ctaLabel: 'View Body Deo Bar',
    headline: 'Alum Body Deo Bar.',
    caption:
      'Solid rinse-off potassium alum body bar in Single (100g) and Pack of 3 value format.',
  },
  {
    key: 'body-bar-aloe',
    name: 'Aloe Deo Bar',
    bg: '#00875A',
    text: '#FFFFFF',
    poster: '/images/posters/body-deo-bar-aloe.webp',
    alt: 'Alumist Aloe Vera Alum Deo Bar poster with solid green bar, carton, aloe slices, and alum crystals',
    ing: '/images/ingredients/aloe.webp',
    href: '/products/alum-body-deo-bar?variant=ALC-BAR-ALOE-100',
    ctaLabel: 'View Aloe Vera Deo Bar',
    headline: 'Aloe Vera Deo Bar.',
    caption:
      'Solid rinse-off potassium alum body bar infused with aloe vera in Single (100g) and Pack of 3.',
  },
  {
    key: 'spray-deo',
    name: 'Spray Deo',
    bg: '#00C2B8',
    text: '#0B0B0F',
    poster: '/images/posters/spray-deo.webp',
    alt: 'Alumist Natural Alum Spray Deo poster with fine mist bottle and alum crystals',
    ing: '/images/ingredients/crystal.webp',
    href: '/products/alum-spray-deo',
    ctaLabel: 'View Spray Deo',
    headline: 'Alum Spray Deo.',
    caption:
      'Touch-free liquid potassium alum mist in Single (100ml) and Pack of 2 value format.',
  },
];

export function LineupPosterShowcase({ className = '' }: { className?: string }) {
  const [selectedKey, setSelectedKey] = useState<ShowcaseOption['key']>('all');
  const active =
    SHOWCASE_OPTIONS.find((o) => o.key === selectedKey) ?? SHOWCASE_OPTIONS[0]!;

  return (
    <div
      className={`overflow-hidden rounded-[2rem] border-2 border-[#0B0B0F] bg-[#0B0B0F] p-2 sm:p-4 ${className}`.trim()}
    >
      <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
        <div className="relative mx-auto aspect-[3/4] w-full max-w-[460px] overflow-hidden rounded-[1.5rem] bg-[#16161C] lg:col-span-6">
          <div key={active.key} className="alcamist-pdp-swap relative h-full w-full">
            <Image
              src={active.poster}
              alt={active.alt}
              fill
              sizes="(max-width: 1023px) 100vw, 460px"
              className="object-contain object-center"
            />
          </div>
        </div>

        <div className="px-4 pb-6 text-white sm:px-6 lg:col-span-6 lg:py-8">
          <p className="inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
            Full Lineup · 3 Formats
          </p>
          <h3 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-5xl">
            {active.headline}
          </h3>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80 sm:text-base">
            {active.caption}
          </p>

          <div
            className="mt-6 flex flex-wrap gap-2"
            role="radiogroup"
            aria-label="Preview product poster"
          >
            {SHOWCASE_OPTIONS.map((option) => {
              const isSelected = option.key === active.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedKey(option.key)}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full py-1.5 text-xs font-extrabold uppercase tracking-[0.06em] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0F] active:scale-[0.96] [@media(hover:hover)]:hover:scale-[1.04] motion-reduce:transition-none ${
                    option.ing ? 'pl-1.5 pr-3.5' : 'px-4'
                  } ${
                    isSelected
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0B0B0F]'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: option.bg, color: option.text }}
                >
                  {option.ing && (
                    <span className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full bg-white/95">
                      <Image
                        src={option.ing}
                        alt=""
                        fill
                        sizes="24px"
                        className="object-contain p-0.5"
                      />
                    </span>
                  )}
                  <span>{option.name}</span>
                </button>
              );
            })}
          </div>

          {active.href && (
            <Link
              href={active.href}
              prefetch
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.08em] text-[#0B0B0F] transition-transform active:scale-[0.97] [@media(hover:hover)]:hover:scale-[1.03]"
            >
              {active.ctaLabel} <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
