import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import {
  getActiveProducts,
  getApprovedReviews,
  getProductBySlug,
  getStoreSettings,
} from '@/lib/catalog';
import { getLiveCheckoutMode } from '@/lib/checkout-mode';
import { ProductDetailClient } from '@/components/ProductDetailClient';
import { ProductDetailQueryWrapper } from '@/components/ProductDetailQueryWrapper';
import { getProductPhotoPath } from '@/lib/product-photos';
import { canonicalUrl, getSiteUrl, stripBrandSuffix } from '@/lib/site-url';

export const revalidate = 300;

function getProductOgImage(category: string): { path: string; alt: string } {
  if (category === 'bar' || category === 'body-bar') {
    return {
      path: '/images/og/og-body-bar.jpg',
      alt: 'Alumist Alum Body Deo Bar in Natural Crystal and Aloe Vera options',
    };
  }
  if (category === 'spray') {
    return {
      path: '/images/og/og-spray-deo.jpg',
      alt: 'Alumist Alum Spray Deo touch-free potassium alum mist',
    };
  }
  return {
    path: '/images/og/og-roll-on.jpg',
    alt: 'Alumist Crystal Roll-On Stick potassium alum deodorant',
  };
}

function computePriceValidUntil(updatedAt?: string): string {
  const baseYear = updatedAt ? new Date(updatedAt).getUTCFullYear() : 2026;
  const targetYear = Number.isFinite(baseYear) && baseYear >= 2025 ? baseYear + 1 : 2027;
  return `${targetYear}-12-31`;
}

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

  const title = stripBrandSuffix(product.seo_title || product.name);
  const description = product.seo_description || product.subtitle;
  const og = getProductOgImage(product.category);
  const siteUrl = getSiteUrl();
  const absoluteOgUrl = `${siteUrl}${og.path}`;
  const pageCanonical = canonicalUrl(`/products/${product.slug}`);

  return {
    title,
    description,
    alternates: {
      canonical: pageCanonical,
    },
    openGraph: {
      title: `${title} | Alumist`,
      description,
      url: pageCanonical,
      type: 'website',
      locale: 'en_IN',
      siteName: 'Alumist',
      images: [{ url: absoluteOgUrl, width: 1200, height: 630, alt: og.alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Alumist`,
      description,
      images: [{ url: absoluteOgUrl, alt: og.alt }],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, settings, checkoutMode] = await Promise.all([
    getProductBySlug(slug),
    getStoreSettings(),
    getLiveCheckoutMode(),
  ]);
  if (!product) notFound();

  const reviews = await getApprovedReviews(product.id);
  const realReviews = reviews.filter((r) => !r.is_placeholder);
  const siteUrl = getSiteUrl();
  const pageUrl = canonicalUrl(`/products/${product.slug}`);
  const defaultVariant = product.variants.find((v) => v.is_default) ?? product.variants[0];
  const imageUrls = Array.from(
    new Set(
      product.variants
        .map((v) => getProductPhotoPath(product.category, v.title))
        .filter((p): p is string => Boolean(p))
        .map((p) => `${siteUrl}${p}`),
    ),
  );
  const priceValidUntil = computePriceValidUntil(product.updated_at);
  const validFrom = (product.created_at || '2026-12-23').slice(0, 10);
  const returnPolicy = {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: 'IN',
    returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
    merchantReturnLink: canonicalUrl('/policies/refunds'),
  };

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.subtitle,
    image: imageUrls,
    sku: defaultVariant?.sku,
    brand: {
      '@type': 'Brand',
      name: 'Alumist',
    },
    countryOfOrigin: product.country_of_origin,
    offers: product.variants.map((variant) => {
      const shippingPaise =
        variant.price_paise >= settings.free_shipping_threshold_paise
          ? 0
          : settings.flat_shipping_fee_paise;
      return {
        '@type': 'Offer',
        url: pageUrl,
        sku: variant.sku,
        priceCurrency: 'INR',
        price: (variant.price_paise / 100).toFixed(2),
        validFrom,
        priceValidUntil,
        itemCondition: 'https://schema.org/NewCondition',
        availability:
          variant.stock_qty > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        hasMerchantReturnPolicy: returnPolicy,
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          shippingRate: {
            '@type': 'MonetaryAmount',
            value: (shippingPaise / 100).toFixed(2),
            currency: 'INR',
          },
          shippingDestination: {
            '@type': 'DefinedRegion',
            addressCountry: 'IN',
          },
          deliveryTime: {
            '@type': 'ShippingDeliveryTime',
            handlingTime: {
              '@type': 'QuantitativeValue',
              minValue: 1,
              maxValue: 2,
              unitCode: 'DAY',
            },
            transitTime: {
              '@type': 'QuantitativeValue',
              minValue: 2,
              maxValue: 5,
              unitCode: 'DAY',
            },
          },
        },
      };
    }),
  };

  if (realReviews.length > 0) {
    const avgRating =
      realReviews.reduce((sum, r) => sum + Number(r.rating), 0) / realReviews.length;
    jsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: avgRating.toFixed(1),
      reviewCount: realReviews.length,
    };
    jsonLd.review = realReviews.map((r) => ({
      '@type': 'Review',
      author: {
        '@type': 'Person',
        name: r.author_name,
      },
      reviewRating: {
        '@type': 'Rating',
        ratingValue: r.rating,
        bestRating: 5,
        worstRating: 1,
      },
      reviewBody: r.body,
      datePublished: r.created_at.slice(0, 10),
    }));
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Suspense
        fallback={
          <ProductDetailClient
            product={product}
            reviews={reviews}
            settings={settings}
            checkoutMode={checkoutMode}
          />
        }
      >
        <ProductDetailQueryWrapper
          product={product}
          reviews={reviews}
          settings={settings}
          checkoutMode={checkoutMode}
        />
      </Suspense>
    </>
  );
}
