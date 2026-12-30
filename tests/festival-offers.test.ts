import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  adminComboOfferSchema,
  adminFestivalOfferSchema,
  computeComboPricingBreakdown,
  describeComboSlots,
  FESTIVAL_PRESETS,
  FESTIVAL_THEMES,
  guestCheckoutSchema,
  isVariantAllowedForSlot,
  splitPaiseAcrossItems,
} from '@alcamist/shared';
import { DEFAULT_COMBO_OFFERS, DEFAULT_FESTIVAL_OFFER } from '../apps/storefront/src/lib/store-data';
import { computeTimeLeft } from '../apps/storefront/src/components/SaleCountdown';

describe('Festival Offers & Mix-and-Match Combos', () => {
  it('splits combo prices exactly in integer paise with zero rounding drift', () => {
    const split599 = splitPaiseAcrossItems(59900, 3);
    expect(split599).toEqual([19966, 19966, 19968]);
    expect(split599.reduce((a, b) => a + b, 0)).toBe(59900);

    const split399 = splitPaiseAcrossItems(39900, 3);
    expect(split399).toEqual([13300, 13300, 13300]);
    expect(split399.reduce((a, b) => a + b, 0)).toBe(39900);
  });

  it('seeds the exact New Year campaign and two requested combos (₹599 & ₹399)', () => {
    expect(DEFAULT_FESTIVAL_OFFER.festival_name).toBe('New Year Sale');
    expect(DEFAULT_FESTIVAL_OFFER.show_popup).toBe(true);
    expect(DEFAULT_COMBO_OFFERS).toHaveLength(2);

    const complete = DEFAULT_COMBO_OFFERS[0]!;
    expect(complete.combo_price_paise).toBe(59900);
    expect(describeComboSlots(complete.slots)).toBe(
      '1× Roll-On + 1× Single Deo Bar + 1× Single Spray Deo',
    );

    const trio = DEFAULT_COMBO_OFFERS[1]!;
    expect(trio.combo_price_paise).toBe(39900);
    expect(describeComboSlots(trio.slots)).toBe('3× Roll-On');
  });

  it('allows only single body bars (Natural or Aloe Vera) in Single Deo Bar slot and rejects Pack of 3', () => {
    const slot = DEFAULT_COMBO_OFFERS[0]!.slots[1]!;
    expect(isVariantAllowedForSlot({ category: 'body-bar', pack_quantity: 1, is_active: true }, slot)).toBe(true);
    expect(isVariantAllowedForSlot({ category: 'body-bar', pack_quantity: 3, is_active: true }, slot)).toBe(false);
    expect(isVariantAllowedForSlot({ category: 'roll-on', pack_quantity: 1, is_active: true }, slot)).toBe(false);
    expect(isVariantAllowedForSlot({ category: 'body-bar', pack_quantity: 1, is_active: false }, slot)).toBe(false);
  });

  it('provides valid presets & matching colour themes for major Indian festivals', () => {
    const ids = FESTIVAL_PRESETS.map((p) => p.id);
    expect(ids).toContain('new-year');
    expect(ids).toContain('holi');
    expect(ids).toContain('diwali');
    expect(ids).toContain('eid');
    expect(ids).toContain('rakhi');
    for (const preset of FESTIVAL_PRESETS) {
      expect(FESTIVAL_THEMES[preset.themeKey]).toBeDefined();
    }
  });

  it('accepts combo-only checkout payloads while rejecting completely empty carts', () => {
    const validComboOnly = guestCheckoutSchema.safeParse({
      customerName: 'TEST Buyer',
      customerPhone: '9876543210',
      addressLine1: '123 Test Street',
      city: 'Delhi',
      state: 'Delhi',
      pincode: '110001',
      items: [],
      combos: [
        {
          comboId: '55555555-5555-4555-8555-555555555502',
          selectedVariantIds: [
            '22222222-2222-4222-8222-222222222201',
            '22222222-2222-4222-8222-222222222202',
            '22222222-2222-4222-8222-222222222203',
          ],
          quantity: 1,
        },
      ],
    });
    expect(validComboOnly.success).toBe(true);

    const emptyBoth = guestCheckoutSchema.safeParse({
      customerName: 'TEST Buyer',
      customerPhone: '9876543210',
      addressLine1: '123 Test Street',
      city: 'Delhi',
      state: 'Delhi',
      pincode: '110001',
      items: [],
      combos: [],
    });
    expect(emptyBoth.success).toBe(false);
  });

  it('validates admin festival & combo schemas cleanly', () => {
    expect(
      adminFestivalOfferSchema.safeParse({
        festivalName: 'Diwali Sale',
        headline: 'Diwali Mega Combo Sale',
        subheadline: 'Save on festive combos',
        badgeText: 'Diwali Special',
        themeKey: 'diwali',
        isActive: true,
        showPopup: true,
        showHeaderLink: true,
        endsAt: null,
      }).success,
    ).toBe(true);

    expect(
      adminComboOfferSchema.safeParse({
        title: 'Festive Trio',
        subtitle: 'Any 3 roll-ons',
        badgeText: 'Popular',
        comboPricePaise: 39900,
        slots: [{ id: 's1', label: '1st Roll-On', category: 'roll-on', packQuantity: 1 }],
        sortOrder: 1,
        isActive: true,
      }).success,
    ).toBe(true);
  });

  it('includes RLS policies and service_role grants in the festival offers migration', () => {
    const sql = readFileSync(
      path.resolve(process.cwd(), 'supabase/migrations/20261230000002_festival_offers_and_combos.sql'),
      'utf8',
    );
    expect(sql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain('public.is_admin()');
    expect(sql).toContain('GRANT ALL ON public.festival_offers TO service_role');
    expect(sql).toContain('GRANT ALL ON public.combo_offers TO service_role');
    expect(sql).toContain('59900');
    expect(sql).toContain('39900');
  });

  it('includes combos in the SiteHeader bag count badge', () => {
    const headerSrc = readFileSync(
      path.resolve(process.cwd(), 'apps/storefront/src/components/SiteHeader.tsx'),
      'utf8',
    );
    expect(headerSrc).toContain('useCartStore((s) => s.combos)');
    expect(headerSrc).toContain('(combos ?? []).reduce((sum, combo) => sum + combo.quantity, 0)');
  });

  it('computes 48-hour live sale countdown accurately and expires cleanly', () => {
    const base = Date.parse('2026-12-30T14:48:00.000Z');
    const in48h = '2027-01-01T14:48:00.000Z';
    const left = computeTimeLeft(in48h, base);
    expect(left.expired).toBe(false);
    expect(left.totalHours).toBe(48);
    expect(left.days).toBe(2);
    expect(left.minutes).toBe(0);
    expect(left.seconds).toBe(0);

    const expired = computeTimeLeft(in48h, base + 49 * 3600 * 1000);
    expect(expired.expired).toBe(true);

    const sql = readFileSync(
      path.resolve(process.cwd(), 'supabase/migrations/20261230000005_set_48h_sale_countdown.sql'),
      'utf8',
    );
    expect(sql).toContain("interval '48 hours'");
  });

  it('computes combo strikethrough and savings against the exact same base (no ₹1,097 vs Save ₹128 mismatch)', () => {
    // Reproduces the exact screenshot case: selling total ₹727, MRP total ₹1,097, combo ₹599
    const screenshotCase = computeComboPricingBreakdown(
      [
        { pricePaise: 24900, mrpPaise: 49900 },
        { pricePaise: 19900, mrpPaise: 24900 },
        { pricePaise: 27900, mrpPaise: 34900 },
      ],
      59900,
    );
    expect(screenshotCase.regularTotalPaise).toBe(72700);
    expect(screenshotCase.mrpTotalPaise).toBe(109700);
    expect(screenshotCase.compareAtPaise).toBe(72700);
    expect(screenshotCase.savingsPaise).toBe(12800);
    expect(screenshotCase.compareAtPaise - screenshotCase.comboPricePaise).toBe(
      screenshotCase.savingsPaise,
    );
    expect(screenshotCase.savingsFromMrpPaise).toBe(49800);
    expect(screenshotCase.savingsBase).toBe('regular');

    // When combo matches or exceeds selling total but is below MRP, compare cleanly to MRP
    const mrpOnlyCase = computeComboPricingBreakdown(
      [{ pricePaise: 50000, mrpPaise: 70000 }],
      50000,
    );
    expect(mrpOnlyCase.compareAtPaise).toBe(70000);
    expect(mrpOnlyCase.savingsPaise).toBe(20000);
    expect(mrpOnlyCase.compareAtPaise - mrpOnlyCase.comboPricePaise).toBe(
      mrpOnlyCase.savingsPaise,
    );
    expect(mrpOnlyCase.savingsBase).toBe('mrp');

    // When combo is >= both selling total and MRP, show zero savings
    const noSavings = computeComboPricingBreakdown(
      [{ pricePaise: 40000, mrpPaise: 45000 }],
      50000,
    );
    expect(noSavings.savingsPaise).toBe(0);
    expect(noSavings.savingsBase).toBe('none');
  });
});
