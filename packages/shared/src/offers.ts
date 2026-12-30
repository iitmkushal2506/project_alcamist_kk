// Browser-safe (zero-zod) festival offer themes, presets, and combo math helpers.

export type FestivalThemeKey =
  | 'new-year'
  | 'diwali'
  | 'holi'
  | 'fresh'
  | 'classic'
  | 'festive-red';

export type ComboSlotCategory = 'roll-on' | 'body-bar' | 'spray-deo';

export interface ComboSlotDefinition {
  id: string;
  label: string;
  category: ComboSlotCategory;
  packQuantity: 1 | 2 | 3 | null;
}

export interface FestivalThemeStyle {
  key: FestivalThemeKey;
  label: string;
  swatchHex: string;
  gradient: string;
  text: '#FFFFFF' | '#0B0B0F';
  mutedText: string;
  badgeBg: string;
  badgeText: string;
  buttonBg: string;
  buttonText: string;
  cardAccent: string;
}

export const FESTIVAL_THEMES: Record<FestivalThemeKey, FestivalThemeStyle> = {
  'new-year': {
    key: 'new-year',
    label: 'New Year (Royal Blue & Gold)',
    swatchHex: '#1F5BFF',
    gradient: 'radial-gradient(circle at 20% 20%, #3B6FFF 0%, #112A8F 55%, #0B0F2E 100%)',
    text: '#FFFFFF',
    mutedText: 'rgba(255,255,255,0.86)',
    badgeBg: '#FFD166',
    badgeText: '#0B0B0F',
    buttonBg: '#FFD166',
    buttonText: '#0B0B0F',
    cardAccent: '#1F5BFF',
  },
  diwali: {
    key: 'diwali',
    label: 'Diwali (Saffron & Gold)',
    swatchHex: '#E85D04',
    gradient: 'radial-gradient(circle at 20% 20%, #FF8C24 0%, #C84400 56%, #571700 100%)',
    text: '#FFFFFF',
    mutedText: 'rgba(255,255,255,0.88)',
    badgeBg: '#FFD166',
    badgeText: '#0B0B0F',
    buttonBg: '#FFD166',
    buttonText: '#0B0B0F',
    cardAccent: '#E85D04',
  },
  holi: {
    key: 'holi',
    label: 'Holi (Pink & Lime)',
    swatchHex: '#D61F69',
    gradient: 'radial-gradient(circle at 20% 20%, #F04D8E 0%, #9E1B6C 56%, #45105B 100%)',
    text: '#FFFFFF',
    mutedText: 'rgba(255,255,255,0.88)',
    badgeBg: '#B6F000',
    badgeText: '#0B0B0F',
    buttonBg: '#B6F000',
    buttonText: '#0B0B0F',
    cardAccent: '#D61F69',
  },
  fresh: {
    key: 'fresh',
    label: 'Fresh Green (Emerald & Lime)',
    swatchHex: '#00875A',
    gradient: 'radial-gradient(circle at 20% 20%, #19A978 0%, #006644 58%, #042E22 100%)',
    text: '#FFFFFF',
    mutedText: 'rgba(255,255,255,0.88)',
    badgeBg: '#B6F000',
    badgeText: '#0B0B0F',
    buttonBg: '#B6F000',
    buttonText: '#0B0B0F',
    cardAccent: '#00875A',
  },
  'festive-red': {
    key: 'festive-red',
    label: 'Festive Red (Crimson & Gold)',
    swatchHex: '#A8263A',
    gradient: 'radial-gradient(circle at 20% 20%, #D93B54 0%, #8A172A 58%, #3B0913 100%)',
    text: '#FFFFFF',
    mutedText: 'rgba(255,255,255,0.88)',
    badgeBg: '#FFD166',
    badgeText: '#0B0B0F',
    buttonBg: '#FFD166',
    buttonText: '#0B0B0F',
    cardAccent: '#A8263A',
  },
  classic: {
    key: 'classic',
    label: 'Classic Black & Lime',
    swatchHex: '#0B0B0F',
    gradient: 'radial-gradient(circle at 25% 20%, #262632 0%, #121218 60%, #0B0B0F 100%)',
    text: '#FFFFFF',
    mutedText: 'rgba(255,255,255,0.84)',
    badgeBg: '#B6F000',
    badgeText: '#0B0B0F',
    buttonBg: '#B6F000',
    buttonText: '#0B0B0F',
    cardAccent: '#0B0B0F',
  },
};

export function getFestivalTheme(themeKey?: string | null): FestivalThemeStyle {
  if (themeKey && themeKey in FESTIVAL_THEMES) {
    return FESTIVAL_THEMES[themeKey as FestivalThemeKey];
  }
  return FESTIVAL_THEMES['new-year'];
}

export interface FestivalPreset {
  id: string;
  festivalName: string;
  headline: string;
  subheadline: string;
  badgeText: string;
  themeKey: FestivalThemeKey;
}

export const FESTIVAL_PRESETS: readonly FestivalPreset[] = [
  {
    id: 'new-year',
    festivalName: 'New Year Sale',
    headline: 'New Year Freshness Sale',
    subheadline: 'Build your own Alumist combo — pick your favourite variants at special New Year prices.',
    badgeText: 'Limited Time · New Year Offer',
    themeKey: 'new-year',
  },
  {
    id: 'makar-sankranti',
    festivalName: 'Makar Sankranti Sale',
    headline: 'Sankranti Special Combos',
    subheadline: 'Celebrate fresh beginnings with custom Alumist combos at festival prices.',
    badgeText: 'Sankranti Offer',
    themeKey: 'diwali',
  },
  {
    id: 'republic-day',
    festivalName: 'Republic Day Sale',
    headline: 'Republic Day Value Combos',
    subheadline: 'Made in India mineral care — pick your own combo at special prices.',
    badgeText: 'Republic Day Special',
    themeKey: 'fresh',
  },
  {
    id: 'holi',
    festivalName: 'Holi Sale',
    headline: 'Holi Colour & Freshness Sale',
    subheadline: 'Pick your favourite colours and build a custom festive combo.',
    badgeText: 'Limited Time · Holi Offer',
    themeKey: 'holi',
  },
  {
    id: 'eid',
    festivalName: 'Eid Sale',
    headline: 'Eid Mubarak Combo Offers',
    subheadline: 'Gift or refresh with your own mix-and-match Alumist combos.',
    badgeText: 'Eid Special Offer',
    themeKey: 'fresh',
  },
  {
    id: 'rakhi',
    festivalName: 'Raksha Bandhan Sale',
    headline: 'Rakhi Gifting Combos',
    subheadline: 'Curate a thoughtful everyday freshness combo for your siblings.',
    badgeText: 'Rakhi Special',
    themeKey: 'festive-red',
  },
  {
    id: 'independence-day',
    festivalName: 'Independence Day Sale',
    headline: 'Freedom Sale Combos',
    subheadline: 'Build your everyday phitkari care combo at special festival prices.',
    badgeText: 'Independence Day Offer',
    themeKey: 'diwali',
  },
  {
    id: 'navratri',
    festivalName: 'Navratri Sale',
    headline: 'Navratri Festive Combos',
    subheadline: 'Nine nights of celebration — mix & match your favourite Alumist variants.',
    badgeText: 'Navratri Special',
    themeKey: 'festive-red',
  },
  {
    id: 'diwali',
    festivalName: 'Diwali Sale',
    headline: 'Diwali Mega Combo Sale',
    subheadline: 'Festive gifting and everyday freshness — build your own combo & save big.',
    badgeText: 'Limited Time · Diwali Offer',
    themeKey: 'diwali',
  },
  {
    id: 'christmas',
    festivalName: 'Christmas Sale',
    headline: 'Christmas Gift Combos',
    subheadline: 'Share everyday freshness — build a custom Alumist combo box.',
    badgeText: 'Holiday Special',
    themeKey: 'festive-red',
  },
  {
    id: 'flash-sale',
    festivalName: 'Weekend Flash Sale',
    headline: 'Weekend Combo Offers',
    subheadline: 'Limited-time mix & match combo prices on Alumist essentials.',
    badgeText: 'Flash Offer',
    themeKey: 'classic',
  },
];

export const COMBO_SLOT_TYPES: readonly {
  value: string;
  label: string;
  defaultSlotLabel: string;
  category: ComboSlotCategory;
  packQuantity: 1 | 2 | 3 | null;
}[] = [
  {
    value: 'roll-on:1',
    label: 'Roll-On Stick (60g, any variant)',
    defaultSlotLabel: 'Choose Your Roll-On (60g)',
    category: 'roll-on',
    packQuantity: 1,
  },
  {
    value: 'body-bar:1',
    label: 'Single Alum Deo Bar (100g, Natural or Aloe Vera)',
    defaultSlotLabel: 'Choose Your Alum Deo Bar (100g)',
    category: 'body-bar',
    packQuantity: 1,
  },
  {
    value: 'body-bar:3',
    label: 'Pack of 3 Alum Deo Bars (3 × 100g)',
    defaultSlotLabel: 'Choose Your Bar Pack of 3',
    category: 'body-bar',
    packQuantity: 3,
  },
  {
    value: 'spray-deo:1',
    label: 'Single Alum Spray Deo (100ml)',
    defaultSlotLabel: 'Choose Your Spray Deo (100ml)',
    category: 'spray-deo',
    packQuantity: 1,
  },
  {
    value: 'spray-deo:2',
    label: 'Pack of 2 Alum Spray Deo (2 × 100ml)',
    defaultSlotLabel: 'Choose Your Spray Pack of 2',
    category: 'spray-deo',
    packQuantity: 2,
  },
];

export function isVariantAllowedForSlot(
  variant: { category: string; pack_quantity: number; is_active?: boolean },
  slot: ComboSlotDefinition,
): boolean {
  if (variant.is_active === false) return false;
  if (variant.category !== slot.category) return false;
  if (slot.packQuantity !== null && variant.pack_quantity !== slot.packQuantity) return false;
  return true;
}

/**
 * Splits an integer combo price (in paise) across `slotCount` order item rows
 * so the exact sum matches `comboPricePaise` with zero rounding drift.
 * Example: 59900 across 3 slots -> [19966, 19966, 19968] (sum = 59900).
 * Example: 39900 across 3 slots -> [13300, 13300, 13300] (sum = 39900).
 */
export function splitPaiseAcrossItems(totalPaise: number, slotCount: number): number[] {
  if (!Number.isInteger(totalPaise) || totalPaise < 0 || !Number.isInteger(slotCount) || slotCount <= 0) {
    throw new Error('Invalid combo price or slot count');
  }
  const base = Math.floor(totalPaise / slotCount);
  const remainder = totalPaise - base * slotCount;
  return Array.from({ length: slotCount }, (_, idx) =>
    idx === slotCount - 1 ? base + remainder : base,
  );
}

/** Returns a plain-English summary of combo slots for non-tech admins & customers. */
export function describeComboSlots(slots: ComboSlotDefinition[]): string {
  const counts = new Map<string, number>();
  for (const slot of slots) {
    let name = 'Item';
    if (slot.category === 'roll-on') name = 'Roll-On';
    else if (slot.category === 'body-bar') name = slot.packQuantity === 3 ? 'Bar Pack of 3' : 'Single Deo Bar';
    else if (slot.category === 'spray-deo') name = slot.packQuantity === 2 ? 'Spray Pack of 2' : 'Single Spray Deo';
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([label, count]) => `${count}× ${label}`)
    .join(' + ');
}

export interface ComboPricingBreakdown {
  comboPricePaise: number;
  regularTotalPaise: number;
  mrpTotalPaise: number;
  savingsFromRegularPaise: number;
  savingsFromMrpPaise: number;
  /** Strikethrough amount strictly matching `savingsPaise`: `compareAtPaise - comboPricePaise === savingsPaise`. */
  compareAtPaise: number;
  savingsPaise: number;
  savingsBase: 'regular' | 'mrp' | 'none';
}

/**
 * Single source of truth for combo savings math.
 * Always pairs the strikethrough price and the "Save ₹X" badge against the exact
 * same base so `compareAtPaise - comboPricePaise === savingsPaise` is guaranteed.
 */
export function computeComboPricingBreakdown(
  items: ReadonlyArray<{ pricePaise: number; mrpPaise: number }>,
  comboPricePaise: number,
): ComboPricingBreakdown {
  const safeCombo = Math.max(0, Math.round(Number(comboPricePaise) || 0));
  const regularTotalPaise = items.reduce(
    (sum, item) => sum + Math.max(0, Math.round(Number(item.pricePaise) || 0)),
    0,
  );
  const mrpTotalPaise = items.reduce(
    (sum, item) => sum + Math.max(0, Math.round(Number(item.mrpPaise) || 0)),
    0,
  );
  const savingsFromRegularPaise = Math.max(0, regularTotalPaise - safeCombo);
  const savingsFromMrpPaise = Math.max(0, mrpTotalPaise - safeCombo);

  if (savingsFromRegularPaise > 0) {
    return {
      comboPricePaise: safeCombo,
      regularTotalPaise,
      mrpTotalPaise,
      savingsFromRegularPaise,
      savingsFromMrpPaise,
      compareAtPaise: regularTotalPaise,
      savingsPaise: savingsFromRegularPaise,
      savingsBase: 'regular',
    };
  }
  if (savingsFromMrpPaise > 0) {
    return {
      comboPricePaise: safeCombo,
      regularTotalPaise,
      mrpTotalPaise,
      savingsFromRegularPaise,
      savingsFromMrpPaise,
      compareAtPaise: mrpTotalPaise,
      savingsPaise: savingsFromMrpPaise,
      savingsBase: 'mrp',
    };
  }
  return {
    comboPricePaise: safeCombo,
    regularTotalPaise,
    mrpTotalPaise,
    savingsFromRegularPaise: 0,
    savingsFromMrpPaise: 0,
    compareAtPaise: safeCombo,
    savingsPaise: 0,
    savingsBase: 'none',
  };
}

export function slugifyComboTitle(title: string): string {
  const cleaned = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || `combo-${Date.now()}`;
}
