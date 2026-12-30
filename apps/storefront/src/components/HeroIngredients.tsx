'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { getIngredientPhotoPath } from '@/lib/ingredient-photos';

export type HeroVariantKey =
  | 'aloe'
  | 'turmeric'
  | 'crystal'
  | 'natural'
  | 'rose'
  | 'charcoal'
  | 'cool-mint'
  | 'lavender'
  | 'manjistha'
  | 'musk'
  | 'sandalwood'
  | 'coffee'
  | 'palash';

interface HeroIngredientPlacement {
  className: string;
  alt: string;
  showOnMobile: boolean;
  delayMs: number;
  enterFrom: string;
  rotationDeg: number;
}

const VARIANT_LABELS: Record<HeroVariantKey, string> = {
  aloe: 'Fresh aloe vera leaves and gel slices',
  turmeric: 'Fresh turmeric root, cut slices, and powder',
  crystal: 'Raw potassium alum (phitkari) crystals',
  natural: 'Raw potassium alum (phitkari) crystals',
  rose: 'Fresh pink rose bloom and petals',
  charcoal: 'Activated charcoal pieces',
  'cool-mint': 'Fresh cool mint leaves with water droplets',
  lavender: 'Fresh purple lavender sprigs and blossoms',
  manjistha: 'Manjistha root bark sticks and crimson powder',
  musk: 'Golden amber musk resin crystals and seed pods',
  sandalwood: 'Sandalwood logs, curled shavings, and powder',
  coffee: 'Roasted coffee beans, ground coffee, and coffee cherries',
  palash: 'Fresh orange palash blossoms and green leaves',
};

/**
 * Only real, studio-cutout transparent WebP ingredient photographs are rendered.
 * Fewer pieces render on phones (`showOnMobile`) and only the selected variant's
 * image is mounted so mobile browsers never preload unused variants upfront.
 * Animates strictly `transform` and `opacity` and respects prefers-reduced-motion.
 */
function getPlacements(layer: 'back' | 'front', variantKey: HeroVariantKey): HeroIngredientPlacement[] {
  const label = VARIANT_LABELS[variantKey];
  if (layer === 'back') {
    return [
      {
        className:
          'hidden sm:block sm:-left-12 sm:top-6 sm:w-28 lg:-left-20 lg:top-8 lg:w-40',
        alt: label,
        showOnMobile: false,
        delayMs: 40,
        enterFrom: 'translate3d(-18px, -10px, 0) scale(0.86)',
        rotationDeg: -8,
      },
    ];
  }

  return [
    {
      className:
        'bottom-0 -right-2 w-20 min-[390px]:w-24 sm:-bottom-4 sm:-right-10 sm:w-36 lg:-bottom-5 lg:-right-14 lg:w-44',
      alt: label,
      showOnMobile: true,
      delayMs: 110,
      enterFrom: 'translate3d(18px, 14px, 0) scale(0.86)',
      rotationDeg: 4,
    },
  ];
}

export function HeroIngredients({
  variantKey,
  layer,
}: {
  variantKey: HeroVariantKey;
  layer: 'back' | 'front';
}) {
  const [renderedKey, setRenderedKey] = useState<HeroVariantKey>(variantKey);
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (variantKey === renderedKey) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      timerRef.current = window.setTimeout(() => {
        setRenderedKey(variantKey);
        setPhase('in');
      }, 0);
      return () => {
        if (timerRef.current) window.clearTimeout(timerRef.current);
      };
    }

    timerRef.current = window.setTimeout(() => {
      setPhase('out');
      timerRef.current = window.setTimeout(() => {
        setRenderedKey(variantKey);
        setPhase('in');
      }, 150);
    }, 0);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [variantKey, renderedKey]);

  const src = getIngredientPhotoPath(renderedKey);
  const placements = getPlacements(layer, renderedKey);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 ${layer === 'front' ? 'z-20' : 'z-0'}`}
    >
      {placements.map((item, idx) => (
        <div
          key={`${renderedKey}-${layer}-${idx}`}
          className={`absolute aspect-square ${item.className}`}
          style={{
            opacity: phase === 'in' ? 1 : 0,
            transform:
              phase === 'in'
                ? `translate3d(0,0,0) scale(1) rotate(${item.rotationDeg}deg)`
                : item.enterFrom,
            transition: `transform 380ms cubic-bezier(0.22, 1, 0.36, 1) ${item.delayMs}ms, opacity 260ms ease ${item.delayMs}ms`,
            willChange: 'transform, opacity',
          }}
        >
          <div className="alcamist-float h-full w-full">
            <Image
              src={src}
              alt=""
              fill
              sizes="(max-width: 640px) 112px, (max-width: 1024px) 160px, 210px"
              priority={layer === 'front'}
              className="object-contain drop-shadow-[0_14px_20px_rgba(11,11,15,0.34)]"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
