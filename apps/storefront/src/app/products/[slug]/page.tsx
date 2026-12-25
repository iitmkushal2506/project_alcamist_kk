import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import {
  getActiveProducts,
  getApprovedReviews,
  getProductBySlug,
  getStoreSettings,
} from '@/lib/catalog';
import { ProductDetailClient } from '@/components/ProductDetailClient';
import { ProductDetailQueryWrapper } from '@/components/ProductDetailQueryWrapper';

export const revalidate = 300;

export async function generateStaticParams() {
  const products = await getActiveProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: 'Product Not Found' };

  return {
    title: product.seo_title || product.name,
    description: product.seo_description || product.subtitle,
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([getProductBySlug(slug), getStoreSettings()]);
  if (!product) notFound();

  const reviews = await getApprovedReviews(product.id);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://alcamist.in';
  const defaultVariant = product.variants.find((v) => v.is_default) ?? product.variants[0];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.subtitle,
    sku: defaultVariant?.sku,
    brand: {
      '@type': 'Brand',
      name: 'ALUMIST',
    },
    countryOfOrigin: product.country_of_origin,
    offers: product.variants.map((variant) => ({
      '@type': 'Offer',
      url: `${siteUrl}/products/${product.slug}`,
      priceCurrency: 'INR',
      price: (variant.price_paise / 100).toFixed(2),
      sku: variant.sku,
      availability:
        variant.stock_qty > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Suspense
        fallback={<ProductDetailClient product={product} reviews={reviews} settings={settings} />}
      >
        <ProductDetailQueryWrapper product={product} reviews={reviews} settings={settings} />
      </Suspense>
    </>
  );
}
