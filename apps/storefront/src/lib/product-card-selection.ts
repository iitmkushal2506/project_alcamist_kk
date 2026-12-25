import type { BenefitPill, ProductVariantRow, ProductWithVariants } from '@alcamist/shared';

export interface ProductCardCartItem {
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  variantTitle: string;
  category: ProductWithVariants['category'];
  sku: string;
  packQuantity: number;
  mrpPaise: number;
  pricePaise: number;
  maxStock: number;
}

/**
 * Returns the product's current default variant (falling back to the first variant).
 */
export function getInitialVariant(variants: ProductVariantRow[]): ProductVariantRow | null {
  if (variants.length === 0) return null;
  return variants.find((v) => v.is_default) ?? variants[0] ?? null;
}

/**
 * Resolves the currently selected variant ID safely, falling back to default.
 */
export function resolveSelectedVariant(
  variants: ProductVariantRow[],
  selectedVariantId: string | null | undefined,
): ProductVariantRow | null {
  if (selectedVariantId) {
    const match = variants.find((v) => v.id === selectedVariantId);
    if (match) return match;
  }
  return getInitialVariant(variants);
}

/**
 * Transitions selection only when the target variant exists and is in stock.
 * Out-of-stock variants remain disabled and cannot become selected.
 */
export function selectVariantById(
  variants: ProductVariantRow[],
  currentVariantId: string,
  nextVariantId: string,
): string {
  const target = variants.find((v) => v.id === nextVariantId);
  if (!target || target.stock_qty <= 0) {
    return currentVariantId;
  }
  return target.id;
}

/**
 * Finds the next selectable (in-stock) variant ID for keyboard arrow navigation.
 */
export function getAdjacentInStockVariantId(
  variants: ProductVariantRow[],
  currentVariantId: string,
  direction: 1 | -1,
): string {
  const inStock = variants.filter((v) => v.stock_qty > 0);
  if (inStock.length === 0) return currentVariantId;
  const idx = inStock.findIndex((v) => v.id === currentVariantId);
  if (idx === -1) return inStock[0]!.id;
  const nextIdx = (idx + direction + inStock.length) % inStock.length;
  return inStock[nextIdx]!.id;
}

/**
 * Deduplicates ingredient tags and benefit pills case-insensitively so
 * identical tags (e.g. "Potassium Alum (Phitkari)") render only once.
 */
export function getCardTags(
  ingredients: string[],
  benefitPills: BenefitPill[],
): Array<{ label: string; status?: BenefitPill['status'] }> {
  const seen = new Set<string>();
  const tags: Array<{ label: string; status?: BenefitPill['status'] }> = [];

  const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

  const firstIngredient = ingredients[0]?.trim();
  if (firstIngredient) {
    seen.add(normalize(firstIngredient));
    tags.push({ label: firstIngredient });
  }

  for (const pill of benefitPills) {
    const label = pill.label.trim();
    if (!label) continue;
    const key = normalize(label);
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push({ label, status: pill.status });
    break;
  }

  return tags;
}

/**
 * Builds a product detail page URL with the selected variant pre-selected via query param.
 */
export function buildProductHref(slug: string, variant: Pick<ProductVariantRow, 'sku'>): string {
  return `/products/${slug}?variant=${encodeURIComponent(variant.sku)}`;
}

/**
 * Builds the cart line item payload from the selected variant.
 * Display prices are informational only; checkout always re-verifies totals server-side.
 */
export function buildCartItemFromVariant(
  product: Pick<ProductWithVariants, 'id' | 'slug' | 'name' | 'category'>,
  variant: ProductVariantRow,
): ProductCardCartItem {
  return {
    variantId: variant.id,
    productId: product.id,
    productSlug: product.slug,
    productName: product.name,
    variantTitle: variant.title,
    category: product.category,
    sku: variant.sku,
    packQuantity: variant.pack_quantity,
    mrpPaise: variant.mrp_paise,
    pricePaise: variant.price_paise,
    maxStock: variant.stock_qty,
  };
}
