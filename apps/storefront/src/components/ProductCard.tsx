import type { ProductWithVariants } from '@alcamist/shared';
import { getInitialVariant } from '@/lib/product-card-selection';
import { ProductCardInteractive } from './ProductCardInteractive';
import { ScrollReveal } from './ScrollReveal';

/**
 * Server-rendered product card shell with ScrollReveal and a small
 * client component (`ProductCardInteractive`) for variant/pack selection.
 */
export function ProductCard({
  product,
  index = 0,
}: {
  product: ProductWithVariants;
  index?: number;
}) {
  if (!getInitialVariant(product.variants)) return null;

  return (
    <ScrollReveal delayMs={Math.min(index * 70, 210)} className="flex min-w-0">
      <ProductCardInteractive product={product} />
    </ScrollReveal>
  );
}
