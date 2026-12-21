'use client';

import React, { useEffect } from 'react';
import {
  INGREDIENT_PHOTO_PATHS,
  type IngredientAssetKey,
} from '@/lib/ingredient-photos';

export type HeroVariantKey = 'aloe' | 'turmeric' | 'natural' | 'charcoal';

interface IngredientPiece {
  id: string;
  layer: 'back' | 'front';
  kind: IngredientAssetKey;
  positionClass: string;
  sizeClass: string;
  enterX: number;
  enterY: number;
  rotate: number;
  floatDuration: string;
  delayMs: number;
  hideOnPhone?: boolean;
}

const PIECES_BY_VARIANT: Record<HeroVariantKey, IngredientPiece[]> = {
  aloe: [
    { id: 'aloe-leaf-back-left', layer: 'back', kind: 'aloe-leaf-a', positionClass: '-left-4 top-[14%] sm:-left-10', sizeClass: 'w-20 sm:w-28 lg:w-32', enterX: -44, enterY: -10, rotate: -18, floatDuration: '4.8s', delayMs: 0 },
    { id: 'aloe-leaf-back-right', layer: 'back', kind: 'aloe-leaf-b', positionClass: '-right-4 bottom-[22%] sm:-right-10', sizeClass: 'w-20 sm:w-28 lg:w-32', enterX: 48, enterY: 12, rotate: 16, floatDuration: '5.4s', delayMs: 80 },
    { id: 'aloe-slice-front-right', layer: 'front', kind: 'aloe-slice', positionClass: '-right-1 top-[10%] sm:-right-5', sizeClass: 'w-14 sm:w-20 lg:w-24', enterX: 38, enterY: -16, rotate: 12, floatDuration: '4.3s', delayMs: 140 },
    { id: 'aloe-slice-front-left', layer: 'front', kind: 'aloe-slice', positionClass: 'bottom-[10%] -left-2 sm:-left-6', sizeClass: 'w-14 sm:w-20 lg:w-22', enterX: -38, enterY: 14, rotate: -14, floatDuration: '5.1s', delayMs: 200, hideOnPhone: true },
  ],
  turmeric: [
    { id: 'turmeric-root-back-left', layer: 'back', kind: 'turmeric-root', positionClass: '-left-4 top-[18%] sm:-left-12', sizeClass: 'w-22 sm:w-32 lg:w-36', enterX: -50, enterY: -6, rotate: -14, floatDuration: '5.1s', delayMs: 0 },
    { id: 'turmeric-powder-back-right', layer: 'back', kind: 'turmeric-powder', positionClass: '-right-4 bottom-[16%] sm:-right-8', sizeClass: 'w-20 sm:w-28 lg:w-32', enterX: 46, enterY: 16, rotate: 8, floatDuration: '5.6s', delayMs: 80 },
    { id: 'turmeric-slice-front-right', layer: 'front', kind: 'turmeric-slice', positionClass: '-right-1 top-[14%] sm:-right-6', sizeClass: 'w-14 sm:w-20 lg:w-22', enterX: 40, enterY: -12, rotate: 18, floatDuration: '4.4s', delayMs: 140 },
    { id: 'turmeric-slice-front-left', layer: 'front', kind: 'turmeric-slice', positionClass: 'bottom-[12%] -left-2 sm:-left-6', sizeClass: 'w-14 sm:w-20', enterX: -38, enterY: 16, rotate: -16, floatDuration: '4.9s', delayMs: 200, hideOnPhone: true },
  ],
  natural: [
    { id: 'crystal-back-left', layer: 'back', kind: 'crystal-shard-a', positionClass: '-left-4 top-[14%] sm:-left-10', sizeClass: 'w-18 sm:w-26 lg:w-28', enterX: -46, enterY: -14, rotate: -16, floatDuration: '4.6s', delayMs: 0 },
    { id: 'crystal-back-right', layer: 'back', kind: 'crystal-shard-b', positionClass: '-right-4 bottom-[20%] sm:-right-10', sizeClass: 'w-18 sm:w-26 lg:w-28', enterX: 46, enterY: 14, rotate: 18, floatDuration: '5.2s', delayMs: 80 },
    { id: 'crystal-front-right', layer: 'front', kind: 'crystal-shard-a', positionClass: '-right-1 top-[10%] sm:-right-5', sizeClass: 'w-12 sm:w-18 lg:w-20', enterX: 36, enterY: -18, rotate: 22, floatDuration: '4.3s', delayMs: 140 },
    { id: 'crystal-front-left', layer: 'front', kind: 'crystal-shard-b', positionClass: 'bottom-[10%] -left-2 sm:-left-6', sizeClass: 'w-14 sm:w-18', enterX: -36, enterY: 18, rotate: -24, floatDuration: '5.0s', delayMs: 200, hideOnPhone: true },
  ],
  charcoal: [
    { id: 'charcoal-back-left', layer: 'back', kind: 'charcoal-chunk-a', positionClass: '-left-4 top-[16%] sm:-left-10', sizeClass: 'w-20 sm:w-28 lg:w-32', enterX: -48, enterY: -8, rotate: -12, floatDuration: '5.0s', delayMs: 0 },
    { id: 'charcoal-back-right', layer: 'back', kind: 'charcoal-chunk-b', positionClass: '-right-4 bottom-[20%] sm:-right-10', sizeClass: 'w-20 sm:w-28 lg:w-32', enterX: 48, enterY: 14, rotate: 14, floatDuration: '5.5s', delayMs: 80 },
    { id: 'charcoal-front-right', layer: 'front', kind: 'charcoal-chunk-b', positionClass: '-right-1 top-[12%] sm:-right-5', sizeClass: 'w-14 sm:w-18 lg:w-20', enterX: 38, enterY: -16, rotate: 20, floatDuration: '4.5s', delayMs: 140 },
    { id: 'charcoal-front-left', layer: 'front', kind: 'charcoal-chunk-a', positionClass: 'bottom-[12%] -left-2 sm:-left-6', sizeClass: 'w-14 sm:w-20', enterX: -36, enterY: 16, rotate: -20, floatDuration: '5.3s', delayMs: 200, hideOnPhone: true },
  ],
};

function IngredientSvg({ kind }: { kind: IngredientAssetKey }) {
  switch (kind) {
    case 'aloe-leaf-a':
      return (
        <svg viewBox="0 0 140 160" className="h-auto w-full drop-shadow-xl" fill="none">
          <path d="M26 146C24 98 54 44 114 14C108 66 84 118 42 148Z" fill="#19A974" />
          <path d="M36 144C46 102 74 58 114 14C94 56 68 106 42 148Z" fill="#0D7A52" />
          <path d="M32 104L24 96M46 74L38 66M68 48L62 39M90 28L86 19" stroke="#B6F000" strokeWidth="3" strokeLinecap="round" />
          <path d="M40 128C62 96 84 62 102 30" stroke="#7CE8BE" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.65" />
        </svg>
      );
    case 'aloe-leaf-b':
      return (
        <svg viewBox="0 0 140 160" className="h-auto w-full drop-shadow-xl" fill="none">
          <path d="M112 146C116 96 86 42 26 14C34 68 58 120 96 148Z" fill="#1EC48A" />
          <path d="M100 144C90 100 66 56 26 14C50 58 72 108 96 148Z" fill="#0B6E4A" />
          <path d="M104 102L114 94M88 72L98 64M66 46L74 37" stroke="#B6F000" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'aloe-slice':
      return (
        <svg viewBox="0 0 120 100" className="h-auto w-full drop-shadow-lg" fill="none">
          <path d="M12 52C22 24 66 12 104 28L96 76C58 92 22 80 12 52Z" fill="#0B7A52" />
          <path d="M18 52C28 28 66 18 98 32L91 70C58 84 26 74 18 52Z" fill="#D5FCEB" fillOpacity="0.92" />
          <path d="M30 48C42 34 68 30 88 38" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.85" />
        </svg>
      );
    case 'turmeric-root':
      return (
        <svg viewBox="0 0 160 120" className="h-auto w-full drop-shadow-xl" fill="none">
          <path d="M16 74C14 54 34 42 54 44C62 28 84 22 98 34C116 26 142 36 144 56C146 76 126 90 104 86C92 98 68 98 54 88C34 94 18 88 16 74Z" fill="#C96F12" />
          <path d="M28 68C32 54 50 48 64 52C76 38 104 38 122 50" stroke="#FFBC42" strokeWidth="5" strokeLinecap="round" strokeOpacity="0.65" />
        </svg>
      );
    case 'turmeric-slice':
      return (
        <svg viewBox="0 0 110 110" className="h-auto w-full drop-shadow-lg" fill="none">
          <circle cx="55" cy="55" r="46" fill="#9E4700" />
          <circle cx="55" cy="55" r="40" fill="#FF7B00" />
          <circle cx="55" cy="55" r="29" fill="#FFAA1D" />
          <circle cx="55" cy="55" r="16" fill="#FFE066" fillOpacity="0.72" />
        </svg>
      );
    case 'turmeric-powder':
      return (
        <svg viewBox="0 0 140 100" className="h-auto w-full drop-shadow-md" fill="none">
          <path d="M16 74C32 42 54 26 70 26C86 26 108 42 124 74C106 84 34 84 16 74Z" fill="#FFD100" />
          <circle cx="14" cy="78" r="3" fill="#FFD100" />
          <circle cx="118" cy="84" r="3.5" fill="#FFD100" />
        </svg>
      );
    case 'crystal-shard-a':
      return (
        <svg viewBox="0 0 120 130" className="h-auto w-full drop-shadow-lg" fill="none">
          <polygon points="60,8 104,48 92,108 58,122 18,96 14,44" fill="#E8F1FF" fillOpacity="0.94" />
          <polygon points="60,8 78,56 38,62 14,44" fill="#FFFFFF" />
          <polygon points="78,56 104,48 92,108 58,122" fill="#B9D0FF" fillOpacity="0.88" />
        </svg>
      );
    case 'crystal-shard-b':
      return (
        <svg viewBox="0 0 120 120" className="h-auto w-full drop-shadow-lg" fill="none">
          <polygon points="68,12 108,58 76,108 26,96 16,46" fill="#FFFFFF" fillOpacity="0.92" />
          <polygon points="62,62 108,58 76,108" fill="#A9C6FF" fillOpacity="0.82" />
        </svg>
      );
    case 'charcoal-chunk-a':
      return (
        <svg viewBox="0 0 130 120" className="h-auto w-full drop-shadow-2xl" fill="none">
          <polygon points="24,38 72,14 114,34 110,84 68,106 20,90 12,62" fill="#18181F" />
          <polygon points="24,38 72,14 68,54 26,64" fill="#32323F" />
          <polygon points="72,14 114,34 90,62 68,54" fill="#252531" />
        </svg>
      );
    case 'charcoal-chunk-b':
      return (
        <svg viewBox="0 0 120 110" className="h-auto w-full drop-shadow-2xl" fill="none">
          <polygon points="30,18 86,12 108,50 86,94 34,98 12,60" fill="#16161D" />
          <polygon points="30,18 86,12 66,48 24,48" fill="#353545" />
        </svg>
      );
  }
}

function IngredientVisual({ kind }: { kind: IngredientAssetKey }) {
  const realPhotoPath = INGREDIENT_PHOTO_PATHS[kind];
  if (realPhotoPath) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={realPhotoPath}
        alt=""
        decoding="async"
        loading="eager"
        draggable={false}
        className="h-auto w-full select-none object-contain drop-shadow-[0_18px_28px_rgba(11,11,15,0.38)]"
      />
    );
  }
  return <IngredientSvg kind={kind} />;
}

/**
 * Pure CSS transform+opacity ingredient ring (zero framer-motion runtime!).
 * Defers preloading secondary variants' real photos until idle.
 */
export function HeroIngredients({
  variantKey,
  layer,
}: {
  variantKey: HeroVariantKey;
  layer: 'back' | 'front';
}) {
  const pieces = PIECES_BY_VARIANT[variantKey].filter((p) => p.layer === layer);

  useEffect(() => {
    if (layer !== 'back') return;
    const preloadOthers = () => {
      for (const src of Object.values(INGREDIENT_PHOTO_PATHS)) {
        if (!src) continue;
        const img = new window.Image();
        img.decoding = 'async';
        img.src = src;
      }
    };
    const timer = window.setTimeout(preloadOthers, 600);
    return () => window.clearTimeout(timer);
  }, [layer]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 ${layer === 'back' ? 'z-0' : 'z-20'}`}
    >
      {pieces.map((piece) => (
        <div
          key={`${variantKey}-${piece.id}`}
          className={`alcamist-ingredient-enter absolute ${piece.positionClass} ${piece.sizeClass} ${
            piece.hideOnPhone ? 'hidden sm:block' : ''
          }`}
          style={
            {
              '--ing-x': `${piece.enterX}px`,
              '--ing-y': `${piece.enterY}px`,
              '--ing-from-rot': `${piece.rotate - 8}deg`,
              '--ing-to-rot': `${piece.rotate}deg`,
              animationDelay: `${piece.delayMs}ms`,
            } as React.CSSProperties
          }
        >
          <div className="alcamist-float" style={{ animationDuration: piece.floatDuration }}>
            <IngredientVisual kind={piece.kind} />
          </div>
        </div>
      ))}
    </div>
  );
}
