import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AlertCircle, ArrowLeft } from 'lucide-react';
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
    author: { '@type': 'Organization', name: 'Alcamist' },
    mainEntityOfPage: `${siteUrl}/guides/${article.slug}`,
  };

  const paragraphs = article.content_markdown
    .split(/\n{2,}/)
    .map((p) => p.replace(/^#+\s*/, '').replace(/^>\s*/, '').trim())
    .filter(Boolean);

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Link
        href="/guides"
        className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#0B0B0F] hover:opacity-65"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Guides
      </Link>

      <div className="mt-6 flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#0B0B0F]/60">
        <span>{article.category}</span>
        <span>·</span>
        <span>{article.reading_time_min} min read</span>
      </div>

      <h1 className="mt-3 font-display text-4xl font-extrabold leading-tight text-[#0B0B0F] sm:text-5xl">
        {article.title}
      </h1>

      {(article.is_placeholder || article.has_unverified_claims) && (
        <div className="mt-6 flex items-start gap-2.5 rounded-2xl bg-[#B6F000] p-4 text-xs font-medium leading-relaxed text-[#0B0B0F]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Draft placeholder:</strong> Replace this text with reviewed editorial content
            and verify any factual claims before launch.
          </p>
        </div>
      )}

      <div className="mt-8 space-y-5 text-base leading-relaxed text-[#0B0B0F]/85">
        {paragraphs.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}
      </div>
    </article>
  );
}
