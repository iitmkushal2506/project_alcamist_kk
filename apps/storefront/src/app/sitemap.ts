import type { MetadataRoute } from 'next';
import { getActiveFestivalOffer, getActiveProducts, getPublishedArticles } from '@/lib/catalog';
import { getSiteUrl } from '@/lib/site-url';

const STATIC_LASTMOD = new Date('2026-12-30T00:00:00.000Z');

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const [products, articles, festivalOffer] = await Promise.all([
    getActiveProducts(),
    getPublishedArticles(),
    getActiveFestivalOffer(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: STATIC_LASTMOD, changeFrequency: 'weekly', priority: 1 },
    ...(festivalOffer
      ? [
          {
            url: `${siteUrl}/offers`,
            lastModified: new Date(festivalOffer.offer.updated_at || STATIC_LASTMOD),
            changeFrequency: 'daily' as const,
            priority: 0.9,
          },
        ]
      : []),
    { url: `${siteUrl}/routine`, lastModified: STATIC_LASTMOD, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteUrl}/about`, lastModified: STATIC_LASTMOD, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteUrl}/guides`, lastModified: STATIC_LASTMOD, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteUrl}/faq`, lastModified: STATIC_LASTMOD, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${siteUrl}/contact`, lastModified: STATIC_LASTMOD, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${siteUrl}/policies/privacy`, lastModified: STATIC_LASTMOD, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${siteUrl}/policies/terms`, lastModified: STATIC_LASTMOD, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${siteUrl}/policies/refunds`, lastModified: STATIC_LASTMOD, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${siteUrl}/policies/shipping`, lastModified: STATIC_LASTMOD, changeFrequency: 'yearly', priority: 0.2 },
  ];

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${siteUrl}/products/${p.slug}`,
    lastModified: new Date(p.updated_at || STATIC_LASTMOD),
    changeFrequency: 'weekly',
    priority: 0.9,
  }));

  const articleRoutes: MetadataRoute.Sitemap = articles.map((a) => ({
    url: `${siteUrl}/guides/${a.slug}`,
    lastModified: new Date(a.updated_at || a.published_at || STATIC_LASTMOD),
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...staticRoutes, ...productRoutes, ...articleRoutes];
}
