import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, ShoppingBag } from 'lucide-react';
import { getArticleBySlug, getPublishedArticles } from '@/lib/catalog';
import {
  parseMarkdownBlocks,
  type InlineSegment,
} from '@/lib/markdown';
import { getArticleCoverPhoto, getProductFrameBg } from '@/lib/product-photos';
import { canonicalUrl, getSiteUrl, stripBrandSuffix } from '@/lib/site-url';
import { Breadcrumbs } from '@/components/Breadcrumbs';

export const revalidate = 300;

function getRelatedProducts(slug: string) {
  if (slug.includes('bar') || slug.includes('store')) {
    return [
      { href: '/products/alum-body-deo-bar', name: 'Alum Body Deo Bar', note: 'Natural & Aloe Vera · Single or Pack of 3' },
      { href: '/products/crystal-roll-on-stick', name: 'Crystal Roll-On Stick', note: 'Solid potassium alum · 12 variants' },
    ];
  }
  if (slug.includes('spray')) {
    return [
      { href: '/products/alum-spray-deo', name: 'Alum Spray Deo', note: 'Touch-free mist · 100ml or Pack of 2' },
      { href: '/products/crystal-roll-on-stick', name: 'Crystal Roll-On Stick', note: 'Solid potassium alum · 12 variants' },
    ];
  }
  return [
    { href: '/products/crystal-roll-on-stick', name: 'Crystal Roll-On Stick', note: 'Solid potassium alum · 12 variants' },
    { href: '/products/alum-body-deo-bar', name: 'Alum Body Deo Bar', note: 'Natural & Aloe Vera · Single or Pack of 3' },
    { href: '/products/alum-spray-deo', name: 'Alum Spray Deo', note: 'Touch-free mist · 100ml or Pack of 2' },
  ];
}

export async function generateStaticParams() {
  const articles = await getPublishedArticles();
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) return { title: 'Guide Not Found' };
  const cover = getArticleCoverPhoto(article.slug);
  const title = stripBrandSuffix(article.seo_title || article.title);
  const description = article.seo_description || article.excerpt;
  const siteUrl = getSiteUrl();
  const pageCanonical = canonicalUrl(`/guides/${article.slug}`);
  const ogUrl = `${siteUrl}/images/og/og-guides.jpg`;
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
      type: 'article',
      locale: 'en_IN',
      siteName: 'Alumist',
      publishedTime: article.published_at ?? article.created_at,
      modifiedTime: article.updated_at ?? article.published_at ?? article.created_at,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: cover.alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Alumist`,
      description,
      images: [{ url: ogUrl, alt: cover.alt }],
    },
  };
}

function renderInlineFormatting(segments: InlineSegment[]): React.ReactNode[] {
  return segments.map((seg, idx) => {
    if (seg.type === 'strong') {
      return (
        <strong key={idx} className="font-bold text-[#0B0B0F]">
          {seg.value}
        </strong>
      );
    }
    if (seg.type === 'em') {
      return <em key={idx}>{seg.value}</em>;
    }
    return <span key={idx}>{seg.value}</span>;
  });
}

function renderMarkdownBlocks(markdown: string): React.ReactNode[] {
  return parseMarkdownBlocks(markdown).map((block, idx) => {
    if (block.type === 'h3') {
      return (
        <h3 key={idx} className="pt-3 font-display text-xl font-extrabold text-[#0B0B0F] sm:text-2xl">
          {renderInlineFormatting(block.inlines)}
        </h3>
      );
    }
    if (block.type === 'h2') {
      return (
        <h2 key={idx} className="pt-5 font-display text-2xl font-extrabold text-[#0B0B0F] sm:text-3xl">
          {renderInlineFormatting(block.inlines)}
        </h2>
      );
    }
    if (block.type === 'blockquote') {
      return (
        <blockquote
          key={idx}
          className="rounded-2xl border-l-4 border-[#0B0B0F] bg-[#F5F5F7] p-4 text-sm leading-relaxed text-[#0B0B0F]/85"
        >
          {renderInlineFormatting(block.inlines)}
        </blockquote>
      );
    }
    if (block.type === 'ul') {
      return (
        <ul key={idx} className="list-disc space-y-2 pl-6 text-base leading-relaxed text-[#0B0B0F]/85">
          {block.items.map((item, li) => (
            <li key={li}>{renderInlineFormatting(item)}</li>
          ))}
        </ul>
      );
    }
    if (block.type === 'ol') {
      return (
        <ol key={idx} className="list-decimal space-y-2 pl-6 text-base leading-relaxed text-[#0B0B0F]/85">
          {block.items.map((item, li) => (
            <li key={li}>{renderInlineFormatting(item)}</li>
          ))}
        </ol>
      );
    }
    return (
      <p key={idx} className="text-base leading-relaxed text-[#0B0B0F]/85">
        {renderInlineFormatting(block.inlines)}
      </p>
    );
  });
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) notFound();

  const siteUrl = getSiteUrl();
  const pageUrl = canonicalUrl(`/guides/${article.slug}`);
  const cover = getArticleCoverPhoto(article.slug);
  const relatedProducts = getRelatedProducts(article.slug);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    image: `${siteUrl}${cover.src}`,
    datePublished: article.published_at ?? article.created_at,
    dateModified: article.updated_at ?? article.published_at ?? article.created_at,
    author: { '@type': 'Organization', name: 'Alumist', url: `${siteUrl}/` },
    publisher: {
      '@type': 'Organization',
      name: 'Alumist',
      url: `${siteUrl}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${siteUrl}/images/alumist-logo.png`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': pageUrl,
    },
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mb-4">
        <Breadcrumbs
          items={[
            { name: 'Home', href: '/' },
            { name: 'Care Guides', href: '/guides' },
            { name: article.title, href: `/guides/${article.slug}` },
          ]}
        />
      </div>

      <Link
        href="/guides"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#0B0B0F] hover:opacity-65"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Guides
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#0B0B0F]/60">
        <span>{article.category}</span>
        <span>·</span>
        <span>{article.reading_time_min} min read</span>
      </div>

      <h1 className="mt-3 font-display text-4xl font-extrabold leading-tight text-[#0B0B0F] sm:text-5xl">
        {article.title}
      </h1>

      <p className="mt-4 text-lg font-medium leading-relaxed text-[#0B0B0F]/75">
        {article.excerpt}
      </p>

      <div
        className="relative mt-8 aspect-[4/3] w-full overflow-hidden rounded-[2rem] border border-black/10 shadow-sm"
        style={{ backgroundColor: getProductFrameBg(cover.src) }}
      >
        <Image
          src={cover.src}
          alt={cover.alt}
          fill
          priority
          sizes="(max-width: 768px) 94vw, 720px"
          className="object-contain object-center"
        />
      </div>

      <div className="mt-8 space-y-5">{renderMarkdownBlocks(article.content_markdown)}</div>

      <section className="mt-12 rounded-3xl border-2 border-[#0B0B0F] bg-white p-6">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-[#0B0B0F]" />
          <h2 className="font-display text-xl font-extrabold text-[#0B0B0F]">
            Shop Related Products
          </h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {relatedProducts.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-[#F5F5F7] px-4 py-3.5 transition-colors hover:bg-[#B6F000]"
            >
              <div>
                <p className="text-sm font-extrabold text-[#0B0B0F]">{item.name}</p>
                <p className="text-xs font-medium text-[#0B0B0F]/70">{item.note}</p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#0B0B0F] transition-transform group-hover:translate-x-0.5" />
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-8 rounded-3xl border border-black/10 bg-[#F5F5F7] p-6 text-xs leading-relaxed text-[#0B0B0F]/75">
        <p>
          <strong>Educational note:</strong> This article provides general cosmetic care and
          product-handling information, not medical or dental advice. Stop using any product
          immediately if irritation occurs, and consult a qualified doctor or dentist for
          persistent skin, oral, or health concerns.
        </p>
      </div>
    </article>
  );
}
