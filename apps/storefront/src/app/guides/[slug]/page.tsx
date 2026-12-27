import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getArticleBySlug, getPublishedArticles } from '@/lib/catalog';
import {
  parseMarkdownBlocks,
  type InlineSegment,
} from '@/lib/markdown';
import { getArticleCoverPhoto, getProductFrameBg } from '@/lib/product-photos';

export const revalidate = 300;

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
  const title = article.seo_title || article.title;
  const description = article.seo_description || article.excerpt;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      images: [{ url: cover.src, alt: cover.alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [cover.src],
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

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://alcamist.in').replace(/\/$/, '');
  const cover = getArticleCoverPhoto(article.slug);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    image: `${siteUrl}${cover.src}`,
    datePublished: article.published_at ?? article.created_at,
    author: { '@type': 'Organization', name: 'Alumist' },
    mainEntityOfPage: `${siteUrl}/guides/${article.slug}`,
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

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

      <div className="mt-12 rounded-3xl border border-black/10 bg-[#F5F5F7] p-6 text-xs leading-relaxed text-[#0B0B0F]/75">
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
