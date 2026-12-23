import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getArticleBySlug, getPublishedArticles } from '@/lib/catalog';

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
  return {
    title: article.seo_title || article.title,
    description: article.seo_description || article.excerpt,
  };
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold text-[#0B0B0F]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderMarkdownBlocks(markdown: string): React.ReactNode[] {
  const blocks = markdown
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, idx) => {
    if (block.startsWith('### ')) {
      return (
        <h3 key={idx} className="pt-3 font-display text-xl font-extrabold text-[#0B0B0F] sm:text-2xl">
          {renderInlineFormatting(block.slice(4))}
        </h3>
      );
    }
    if (block.startsWith('## ')) {
      return (
        <h2 key={idx} className="pt-5 font-display text-2xl font-extrabold text-[#0B0B0F] sm:text-3xl">
          {renderInlineFormatting(block.slice(3))}
        </h2>
      );
    }
    if (block.startsWith('> ')) {
      return (
        <blockquote
          key={idx}
          className="rounded-2xl border-l-4 border-[#0B0B0F] bg-[#F5F5F7] p-4 text-sm leading-relaxed text-[#0B0B0F]/85"
        >
          {renderInlineFormatting(block.replace(/^>\s*/gm, ''))}
        </blockquote>
      );
    }

    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.every((l) => l.startsWith('- '))) {
      return (
        <ul key={idx} className="list-disc space-y-2 pl-6 text-base leading-relaxed text-[#0B0B0F]/85">
          {lines.map((line, li) => (
            <li key={li}>{renderInlineFormatting(line.slice(2))}</li>
          ))}
        </ul>
      );
    }
    if (lines.every((l) => /^\d+\.\s+/.test(l))) {
      return (
        <ol key={idx} className="list-decimal space-y-2 pl-6 text-base leading-relaxed text-[#0B0B0F]/85">
          {lines.map((line, li) => (
            <li key={li}>{renderInlineFormatting(line.replace(/^\d+\.\s+/, ''))}</li>
          ))}
        </ol>
      );
    }

    return (
      <p key={idx} className="text-base leading-relaxed text-[#0B0B0F]/85">
        {renderInlineFormatting(block.replace(/\n/g, ' '))}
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

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://alcamist.in';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    datePublished: article.published_at ?? article.created_at,
    author: { '@type': 'Organization', name: 'ALUMIST' },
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
