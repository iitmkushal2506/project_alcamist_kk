import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { computeDiscountPercent } from '@alcamist/shared/money';
import { DEFAULT_PRODUCTS } from '../apps/storefront/src/lib/store-data';
import { getVividTheme, HERO_ROLL_ON_SWATCHES } from '../apps/storefront/src/lib/brand-theme';
import { getIngredientPhotoPath } from '../apps/storefront/src/lib/ingredient-photos';
import { getProductPhotoPath, getProductPhotoPathBySku } from '../apps/storefront/src/lib/product-photos';
import {
  buildCartItemFromVariant,
  buildProductHref,
  getAdjacentInStockVariantId,
  getCardTags,
  getInitialVariant,
  resolveSelectedVariant,
  selectVariantById,
} from '../apps/storefront/src/lib/product-card-selection';

const rollOn = DEFAULT_PRODUCTS.find((p) => p.slug === 'crystal-roll-on-stick')!;
const bodyBar = DEFAULT_PRODUCTS.find((p) => p.slug === 'alum-body-deo-bar')!;
const sprayDeo = DEFAULT_PRODUCTS.find((p) => p.slug === 'alum-spray-deo')!;

describe('ProductCard selectable variant/pack logic', () => {
  it('defaults to the product is_default variant on all three cards', () => {
    expect(rollOn.variants).toHaveLength(12);
    expect(bodyBar.variants).toHaveLength(4);
    expect(sprayDeo.variants).toHaveLength(2);
    expect(getInitialVariant(rollOn.variants)?.title).toBe('Crystal');
    expect(getInitialVariant(bodyBar.variants)?.title).toBe('Pack of 3 (3 × 100g)');
    expect(getInitialVariant(sprayDeo.variants)?.title).toBe('Pack of 2 (2 × 100ml)');
  });

  it('maps Roll-On variants to distinct vivid colours (including hero colours)', () => {
    expect(getVividTheme('roll-on', 'Crystal').bg).toBe('#1F5BFF');
    expect(getVividTheme('roll-on', 'Aloe Vera').bg).toBe('#00875A');
    expect(getVividTheme('roll-on', 'Turmeric').bg).toBe('#FF8A00');
    expect(getVividTheme('roll-on', 'Rose').bg).toBe('#D61F69');
    expect(getVividTheme('roll-on', 'Charcoal').bg).toBe('#6B2BD9');
    expect(getVividTheme('roll-on', 'Musk').bg).toBe('#6E4F3A');
    expect(getVividTheme('roll-on', 'Manjistha').bg).toBe('#A8263A');
    expect(getVividTheme('roll-on', 'Cool Mint').bg).toBe('#009E87');
    expect(getVividTheme('roll-on', 'Lavender').bg).toBe('#7B52D1');
    expect(getVividTheme('roll-on', 'Sandalwood').bg).toBe('#B87333');
    expect(getVividTheme('roll-on', 'Coffee').bg).toBe('#4A2C20');
    expect(getVividTheme('roll-on', 'Palash').bg).toBe('#E85D04');
  });

  it('switches variants and computes updated discount badge and cart item payload', () => {
    const turmeric = rollOn.variants.find((v) => v.title === 'Turmeric')!;
    const nextId = selectVariantById(rollOn.variants, rollOn.variants[0]!.id, turmeric.id);
    expect(nextId).toBe(turmeric.id);

    const resolved = resolveSelectedVariant(rollOn.variants, nextId)!;
    expect(resolved.sku).toBe('ALC-RO-TUR-60');
    expect(computeDiscountPercent(resolved.mrp_paise, resolved.price_paise)).toBe(18);
    expect(buildProductHref(rollOn.slug, resolved)).toBe(
      '/products/crystal-roll-on-stick?variant=ALC-RO-TUR-60',
    );

    const cartItem = buildCartItemFromVariant(rollOn, resolved);
    expect(cartItem).toMatchObject({
      variantId: turmeric.id,
      variantTitle: 'Turmeric',
      sku: 'ALC-RO-TUR-60',
      pricePaise: 44900,
      mrpPaise: 54900,
    });
  });

  it('supports switching Body Deo Bar and Spray Deo packs', () => {
    const singleBar = bodyBar.variants.find((v) => v.pack_quantity === 1)!;
    const pack3Bar = bodyBar.variants.find((v) => v.pack_quantity === 3)!;
    expect(selectVariantById(bodyBar.variants, pack3Bar.id, singleBar.id)).toBe(singleBar.id);
    expect(buildCartItemFromVariant(bodyBar, singleBar).variantTitle).toBe('Single Bar (100g)');
    expect(buildProductHref(bodyBar.slug, pack3Bar)).toContain('ALC-BAR-PK3-300');

    const singleSpray = sprayDeo.variants.find((v) => v.pack_quantity === 1)!;
    const pack2Spray = sprayDeo.variants.find((v) => v.pack_quantity === 2)!;
    expect(selectVariantById(sprayDeo.variants, pack2Spray.id, singleSpray.id)).toBe(singleSpray.id);
    expect(buildCartItemFromVariant(sprayDeo, pack2Spray).variantTitle).toBe('Pack of 2 (2 × 100ml)');
  });

  it('blocks selecting out-of-stock variants and skips them on keyboard arrows', () => {
    const variantsWithOos = rollOn.variants.map((v) =>
      v.title === 'Aloe Vera' ? { ...v, stock_qty: 0 } : v,
    );
    const crystal = variantsWithOos[0]!;
    const aloe = variantsWithOos[1]!;
    const turmeric = variantsWithOos[2]!;

    expect(selectVariantById(variantsWithOos, crystal.id, aloe.id)).toBe(crystal.id);
    // ArrowRight from Crystal skips out-of-stock Aloe Vera and lands on Turmeric
    expect(getAdjacentInStockVariantId(variantsWithOos, crystal.id, 1)).toBe(turmeric.id);
    // ArrowLeft from Turmeric skips out-of-stock Aloe Vera and lands back on Crystal
    expect(getAdjacentInStockVariantId(variantsWithOos, turmeric.id, -1)).toBe(crystal.id);
  });

  it('deduplicates identical ingredient and benefit pill tags (shows ingredient once)', () => {
    const rollOnTags = getCardTags(rollOn.ingredients, rollOn.benefit_pills);
    const alumMatches = rollOnTags.filter((t) =>
      t.label.toLowerCase().includes('potassium alum'),
    );
    expect(alumMatches).toHaveLength(1);
    expect(rollOnTags.map((t) => t.label)).toEqual([
      'Potassium Alum (Phitkari)',
      'Solid mineral stick',
    ]);
  });

  it('maps every variant (18 total) to a unique dedicated product photo', () => {
    const allVariants = DEFAULT_PRODUCTS.flatMap((p) =>
      p.variants.map((v) => ({
        category: p.category,
        title: v.title,
        sku: v.sku,
      })),
    );
    expect(allVariants).toHaveLength(18);

    const byTitle = allVariants.map((v) => getProductPhotoPath(v.category, v.title));
    const bySku = allVariants.map((v) => getProductPhotoPathBySku(v.sku));

    expect(byTitle.every(Boolean)).toBe(true);
    expect(new Set(byTitle).size).toBe(18);
    expect(bySku).toEqual(byTitle);
    // Dedicated Aloe Vera Body Deo Bar photos
    expect(getProductPhotoPathBySku('ALC-BAR-ALOE-100')).toBe(
      '/images/products/body-deo-bar-aloe.webp',
    );
    expect(getProductPhotoPathBySku('ALC-BAR-ALOE-PK3')).toBe(
      '/images/products/body-deo-bar-aloe-pack-3.webp',
    );
    // Dedicated new Roll-On photos
    expect(getProductPhotoPathBySku('ALC-RO-LAV-60')).toBe('/images/products/roll-on-lavender.webp');
    expect(getProductPhotoPathBySku('ALC-RO-MNT-60')).toBe('/images/products/roll-on-cool-mint.webp');
    expect(getProductPhotoPathBySku('ALC-RO-MNJ-60')).toBe('/images/products/roll-on-manjistha.webp');
    expect(getProductPhotoPathBySku('ALC-RO-MSK-60')).toBe('/images/products/roll-on-musk.webp');
    expect(getProductPhotoPathBySku('ALC-RO-COF-60')).toBe('/images/products/roll-on-coffee.webp');
    expect(getProductPhotoPathBySku('ALC-RO-SND-60')).toBe('/images/products/roll-on-sandalwood.webp');
    expect(getProductPhotoPathBySku('ALC-RO-PLS-60')).toBe('/images/products/roll-on-palash.webp');
  });

  it('wires all 12 roll-on variants into the hero with unique transparent ingredient cutouts', () => {
    expect(HERO_ROLL_ON_SWATCHES).toHaveLength(12);
    const paths = HERO_ROLL_ON_SWATCHES.map((swatch) => getIngredientPhotoPath(swatch.key));
    expect(new Set(paths).size).toBe(12);
    for (const relPath of paths) {
      const fullPath = path.resolve(process.cwd(), 'apps/storefront/public', relPath.replace(/^\/+/, ''));
      expect(existsSync(fullPath)).toBe(true);
    }
  });
});
