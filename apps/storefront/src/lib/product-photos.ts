/**
 * Maps storefront product categories, variant titles, SKUs, and guide slugs to
 * the official client product photography saved in `public/images/products/`.
 * All 18 variants have dedicated, unaltered photographs (12 roll-ons, 4 body bars, 2 sprays).
 */
export const ALL_PRODUCT_PHOTOS = {
  rollOnAloe: '/images/products/roll-on-aloe.webp',
  rollOnCrystal: '/images/products/roll-on-crystal.webp',
  rollOnCharcoal: '/images/products/roll-on-charcoal.webp',
  rollOnRose: '/images/products/roll-on-rose.webp',
  rollOnTurmeric: '/images/products/roll-on-turmeric.webp',
  rollOnLavender: '/images/products/roll-on-lavender.webp',
  rollOnCoolMint: '/images/products/roll-on-cool-mint.webp',
  rollOnManjistha: '/images/products/roll-on-manjistha.webp',
  rollOnMusk: '/images/products/roll-on-musk.webp',
  rollOnCoffee: '/images/products/roll-on-coffee.webp',
  rollOnSandalwood: '/images/products/roll-on-sandalwood.webp',
  rollOnPalash: '/images/products/roll-on-palash.webp',
  bodyDeoBar: '/images/products/body-deo-bar.webp',
  bodyDeoBarPack3: '/images/products/body-deo-bar-pack-3.webp',
  bodyDeoBarAloe: '/images/products/body-deo-bar-aloe.webp',
  bodyDeoBarAloePack3: '/images/products/body-deo-bar-aloe-pack-3.webp',
  sprayDeo: '/images/products/spray-deo.webp',
  sprayDeoPack2: '/images/products/spray-deo-pack-2.webp',
} as const;

export function getProductFrameBg(photoSrc: string): string {
  switch (photoSrc) {
    case ALL_PRODUCT_PHOTOS.rollOnAloe:
      return '#F7E2C3';
    case ALL_PRODUCT_PHOTOS.rollOnCrystal:
      return '#FCE4C5';
    case ALL_PRODUCT_PHOTOS.rollOnCharcoal:
      return '#F6DFC1';
    case ALL_PRODUCT_PHOTOS.rollOnRose:
      return '#FCE6CA';
    case ALL_PRODUCT_PHOTOS.rollOnTurmeric:
      return '#FBE0BE';
    case ALL_PRODUCT_PHOTOS.rollOnLavender:
      return '#E7DBCD';
    case ALL_PRODUCT_PHOTOS.rollOnCoolMint:
      return '#E2D8C7';
    case ALL_PRODUCT_PHOTOS.rollOnManjistha:
      return '#EBDACA';
    case ALL_PRODUCT_PHOTOS.rollOnMusk:
      return '#EAD9C6';
    case ALL_PRODUCT_PHOTOS.rollOnCoffee:
      return '#E6D6C5';
    case ALL_PRODUCT_PHOTOS.rollOnSandalwood:
      return '#ECE0CE';
    case ALL_PRODUCT_PHOTOS.rollOnPalash:
      return '#E6DACB';
    case ALL_PRODUCT_PHOTOS.bodyDeoBarPack3:
      return '#696441';
    case ALL_PRODUCT_PHOTOS.bodyDeoBarAloe:
      return '#4D5A3E';
    case ALL_PRODUCT_PHOTOS.bodyDeoBarAloePack3:
      return '#5A653F';
    case ALL_PRODUCT_PHOTOS.sprayDeoPack2:
      return '#6C683C';
    default:
      return '#FFFFFF';
  }
}

export function getProductPhotoPath(category: string, variantTitle = ''): string | null {
  const key = variantTitle.trim().toLowerCase();

  if (category === 'roll-on') {
    if (key.includes('aloe')) return ALL_PRODUCT_PHOTOS.rollOnAloe;
    if (key.includes('turmeric')) return ALL_PRODUCT_PHOTOS.rollOnTurmeric;
    if (key.includes('rose')) return ALL_PRODUCT_PHOTOS.rollOnRose;
    if (key.includes('charcoal')) return ALL_PRODUCT_PHOTOS.rollOnCharcoal;
    if (key.includes('lavender')) return ALL_PRODUCT_PHOTOS.rollOnLavender;
    if (key.includes('mint')) return ALL_PRODUCT_PHOTOS.rollOnCoolMint;
    if (key.includes('manjisth') || key.includes('manjith')) return ALL_PRODUCT_PHOTOS.rollOnManjistha;
    if (key.includes('musk')) return ALL_PRODUCT_PHOTOS.rollOnMusk;
    if (key.includes('coffee')) return ALL_PRODUCT_PHOTOS.rollOnCoffee;
    if (key.includes('sandal') || key.includes('sandle')) return ALL_PRODUCT_PHOTOS.rollOnSandalwood;
    if (key.includes('palash') || key.includes('plash')) return ALL_PRODUCT_PHOTOS.rollOnPalash;
    return ALL_PRODUCT_PHOTOS.rollOnCrystal;
  }

  if (category === 'body-bar') {
    const isAloe = key.includes('aloe');
    const isPackOf3 = key.includes('pack of 3') || key.includes('3 ×') || key.includes('3x');
    if (isAloe) {
      return isPackOf3
        ? ALL_PRODUCT_PHOTOS.bodyDeoBarAloePack3
        : ALL_PRODUCT_PHOTOS.bodyDeoBarAloe;
    }
    return isPackOf3 ? ALL_PRODUCT_PHOTOS.bodyDeoBarPack3 : ALL_PRODUCT_PHOTOS.bodyDeoBar;
  }

  if (category === 'spray-deo') {
    if (key.includes('pack of 2') || key.includes('2 ×') || key.includes('2x')) {
      return ALL_PRODUCT_PHOTOS.sprayDeoPack2;
    }
    return ALL_PRODUCT_PHOTOS.sprayDeo;
  }

  return null;
}

export function getProductPhotoPathBySku(sku = ''): string {
  const normalized = sku.trim().toUpperCase();
  if (normalized.startsWith('ALC-BAR-')) {
    const isAloe = normalized.includes('ALOE');
    const isPackOf3 = normalized.includes('PK3');
    if (isAloe) {
      return isPackOf3
        ? ALL_PRODUCT_PHOTOS.bodyDeoBarAloePack3
        : ALL_PRODUCT_PHOTOS.bodyDeoBarAloe;
    }
    return isPackOf3 ? ALL_PRODUCT_PHOTOS.bodyDeoBarPack3 : ALL_PRODUCT_PHOTOS.bodyDeoBar;
  }
  if (normalized.startsWith('ALC-SP-')) {
    return normalized.includes('PK2')
      ? ALL_PRODUCT_PHOTOS.sprayDeoPack2
      : ALL_PRODUCT_PHOTOS.sprayDeo;
  }
  if (normalized.includes('ALOE')) return ALL_PRODUCT_PHOTOS.rollOnAloe;
  if (normalized.includes('TUR')) return ALL_PRODUCT_PHOTOS.rollOnTurmeric;
  if (normalized.includes('ROS')) return ALL_PRODUCT_PHOTOS.rollOnRose;
  if (normalized.includes('CHA')) return ALL_PRODUCT_PHOTOS.rollOnCharcoal;
  if (normalized.includes('LAV')) return ALL_PRODUCT_PHOTOS.rollOnLavender;
  if (normalized.includes('MNT')) return ALL_PRODUCT_PHOTOS.rollOnCoolMint;
  if (normalized.includes('MNJ')) return ALL_PRODUCT_PHOTOS.rollOnManjistha;
  if (normalized.includes('MSK')) return ALL_PRODUCT_PHOTOS.rollOnMusk;
  if (normalized.includes('COF')) return ALL_PRODUCT_PHOTOS.rollOnCoffee;
  if (normalized.includes('SND')) return ALL_PRODUCT_PHOTOS.rollOnSandalwood;
  if (normalized.includes('PLS')) return ALL_PRODUCT_PHOTOS.rollOnPalash;
  return ALL_PRODUCT_PHOTOS.rollOnCrystal;
}

export function getArticleCoverPhoto(slug: string): { src: string; alt: string } {
  switch (slug) {
    case 'how-to-store-solid-deo-bars':
      return {
        src: ALL_PRODUCT_PHOTOS.bodyDeoBarPack3,
        alt: 'Alumist Alum Body Deo Bar Pack of 3 and cartons on natural stone',
      };
    case 'alum-spray-deo-vs-roll-on-stick':
      return {
        src: ALL_PRODUCT_PHOTOS.sprayDeoPack2,
        alt: 'Alumist Alum Spray Deo Pack of 2 bottles spraying fine mineral mist',
      };
    case 'potassium-alum-vs-antiperspirant':
      return {
        src: ALL_PRODUCT_PHOTOS.rollOnCrystal,
        alt: 'Alumist Crystal Roll-On Stick with raw alum crystals',
      };
    case 'what-is-potassium-alum-phitkari':
      return {
        src: ALL_PRODUCT_PHOTOS.rollOnCrystal,
        alt: 'Alumist Crystal Roll-On Stick beside clear phitkari stones',
      };
    case 'how-to-patch-test-mineral-care':
      return {
        src: ALL_PRODUCT_PHOTOS.rollOnAloe,
        alt: 'Alumist Aloe Vera Roll-On Stick with fresh aloe slices',
      };
    case 'building-a-minimal-daily-routine':
      return {
        src: ALL_PRODUCT_PHOTOS.rollOnTurmeric,
        alt: 'Alumist Turmeric Roll-On Stick with turmeric roots and slices',
      };
    case 'getting-started-with-phitkari-care':
    default:
      return {
        src: ALL_PRODUCT_PHOTOS.rollOnRose,
        alt: 'Alumist Rose Roll-On Stick beside rose bloom and petals',
      };
  }
}

export const COMBO_POSTER_PHOTOS = {
  complete3In1: '/images/offers/combo-3-in-1.webp',
  trioRollOn: '/images/offers/combo-trio-roll-on.webp',
} as const;

/** Maps festival combo offers to the official 3:4 combo posters when applicable. */
export function getComboPosterPhoto(
  titleOrSlug = '',
  slotCategories?: ReadonlyArray<string>,
): { src: string; alt: string } | null {
  const key = titleOrSlug.trim().toLowerCase();
  if (key.includes('trio') || key.includes('pick any 3') || key.includes('3 roll-on')) {
    return {
      src: COMBO_POSTER_PHOTOS.trioRollOn,
      alt: 'Alumist Pick Any 3 Roll-Ons — Mix and match Crystal, Aloe Vera, Turmeric, and more',
    };
  }
  if (key.includes('complete') || key.includes('3-in-1') || key.includes('3 in 1')) {
    return {
      src: COMBO_POSTER_PHOTOS.complete3In1,
      alt: 'Alumist Build Your 3-in-1 Combo — Any Roll-On, Any Deo Bar, and Alum Spray Deo',
    };
  }
  if (slotCategories && slotCategories.length === 3) {
    const uniq = new Set(slotCategories);
    if (uniq.size === 1 && uniq.has('roll-on')) {
      return {
        src: COMBO_POSTER_PHOTOS.trioRollOn,
        alt: 'Alumist Pick Any 3 Roll-Ons — Mix and match your favourite variants',
      };
    }
    if (uniq.has('roll-on') && uniq.has('body-bar') && uniq.has('spray-deo')) {
      return {
        src: COMBO_POSTER_PHOTOS.complete3In1,
        alt: 'Alumist Build Your 3-in-1 Combo — Roll-On, Deo Bar, and Alum Spray Deo',
      };
    }
  }
  return null;
}
