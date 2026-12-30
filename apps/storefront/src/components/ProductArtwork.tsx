import Image from 'next/image';
import React from 'react';
import { getVividTheme } from '@/lib/brand-theme';
import { getProductFrameBg, getProductPhotoPath } from '@/lib/product-photos';

interface ProductArtworkProps {
  category: string;
  variantTitle?: string;
  imageSrc?: string | null;
  className?: string;
  transparentStage?: boolean;
  priority?: boolean;
  showPackBadge?: boolean;
  sizes?: string;
}

/**
 * Displays the official unaltered Alumist product photo (or a custom uploaded
 * image override from Admin when configured) inside a consistent `aspect-square`
 * rounded frame with `object-contain` so zero pixels are ever cropped.
 */
export function ProductArtwork({
  category,
  variantTitle = '',
  imageSrc,
  className = '',
  transparentStage = false,
  priority = false,
  showPackBadge = true,
  sizes = '(max-width: 640px) 88vw, (max-width: 1024px) 44vw, 380px',
}: ProductArtworkProps) {
  const theme = getVividTheme(category, variantTitle);
  const photoSrc =
    imageSrc ||
    getProductPhotoPath(category, variantTitle) ||
    '/images/products/roll-on-crystal.webp';
  const frameBg = getProductFrameBg(photoSrc);
  const isPackOf3 = variantTitle.toLowerCase().includes('pack of 3');
  const isPackOf2 = variantTitle.toLowerCase().includes('pack of 2');
  const packBadge = isPackOf3 ? 'Pack of 3' : isPackOf2 ? 'Pack of 2' : null;
  const isAloeBar = category === 'body-bar' && variantTitle.toLowerCase().includes('aloe');
  const altText =
    category === 'roll-on'
      ? `Alumist Crystal Roll-On Stick — ${variantTitle || theme.label}`
      : category === 'body-bar'
        ? `Alumist ${isAloeBar ? 'Aloe Vera ' : ''}Alum Body Deo Bar${packBadge ? ` (${packBadge})` : ''}`
        : `Alumist Alum Spray Deo${packBadge ? ` (${packBadge})` : ''}`;

  return (
    <div
      className={`relative flex aspect-square w-full items-center justify-center ${
        transparentStage ? '' : 'p-2'
      } ${className}`}
      style={transparentStage ? undefined : { background: theme.gradient }}
    >
      <div
        className="relative z-10 aspect-square w-full overflow-hidden rounded-[1.5rem] border border-black/10 shadow-[0_16px_32px_-14px_rgba(11,11,15,0.4)] sm:rounded-[1.75rem]"
        style={{ backgroundColor: frameBg }}
      >
        <Image
          src={photoSrc}
          alt={altText}
          fill
          sizes={sizes}
          priority={priority}
          className="object-contain object-center"
        />
        {showPackBadge && packBadge && (
          <span className="absolute bottom-2.5 right-2.5 rounded-full bg-[#0B0B0F] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#B6F000] shadow-md">
            {packBadge}
          </span>
        )}
      </div>
    </div>
  );
}
