'use client';

import { useSearchParams } from 'next/navigation';
import type { ProductWithVariants, ReviewRow, StoreSettingsRow } from '@alcamist/shared';
import { ProductDetailClient } from './ProductDetailClient';

/**
 * Reads `?variant=<sku|id>` from URL inside a Suspense boundary so
 * `/products/[slug]` stays statically pre-rendered (ISR 5m).
 */
export function ProductDetailQueryWrapper({
  product,
  reviews,
  settings,
}: {
  product: ProductWithVariants;
  reviews: ReviewRow[];
  settings: StoreSettingsRow;
}) {
  const searchParams = useSearchParams();
  const variantParam = (searchParams.get('variant') ?? '').trim().toLowerCase();
  const matchedVariant = variantParam
    ? product.variants.find(
        (v) =>
          v.sku.toLowerCase() === variantParam || v.id.toLowerCase() === variantParam,
      )
    : undefined;

  return (
    <ProductDetailClient
      key={matchedVariant?.id ?? 'default'}
      product={product}
      reviews={reviews}
      settings={settings}
      initialVariantId={matchedVariant?.id}
    />
  );
}
