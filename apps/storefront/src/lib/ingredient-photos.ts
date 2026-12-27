import type { HeroVariantKey } from '@/components/HeroIngredients';

/**
 * Maps each hero roll-on variant key to its studio-cutout transparent WebP
 * ingredient photo saved in `apps/storefront/public/images/ingredients/`.
 * Source: official client-supplied ingredient cutouts (verified RGBA PNG -> WebP).
 */
export const INGREDIENT_PHOTO_PATHS: Record<HeroVariantKey, string> = {
  aloe: '/images/ingredients/aloe.webp',
  turmeric: '/images/ingredients/turmeric.webp',
  charcoal: '/images/ingredients/charcoal.webp',
  crystal: '/images/ingredients/crystal.webp',
  natural: '/images/ingredients/crystal.webp',
  rose: '/images/ingredients/rose.webp',
};

export function getIngredientPhotoPath(variantKey: HeroVariantKey): string {
  return INGREDIENT_PHOTO_PATHS[variantKey] ?? INGREDIENT_PHOTO_PATHS.crystal;
}
