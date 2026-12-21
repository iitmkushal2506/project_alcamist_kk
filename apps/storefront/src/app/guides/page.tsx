import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { getPublishedArticles } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'Journal & Care Guides',
  description: 'Alum (phitkari) care guides and everyday routine notes from Alcamist.',
};

export const revalidate = 300;

export default async function GuidesPage() {
  const articles = await getPublishedArticles();

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <p className="inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
        Care Guides · Drafts
      </p>
      <h1 className="mt-3 font-display text-4xl font-extrabold text-[#0B0B0F] sm:text-6xl">
        Short reads, zero fluff.
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#0B0B0F]/70 sm:text-base">
        Articles marked Draft are clearly labelled placeholders pending review before launch.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {articles.map((article, idx) => (
          <Link
            key={article.id}
            href={`/guides/${article.slug}`}
            className="group flex flex-col justify-between rounded-[2rem] p-7 transition-transform duration-300 hover:-translate-y-1"
            style={{
              backgroundColor: idx % 2 === 0 ? '#1F5BFF' : '#00C2B8',
              color: idx % 2 === 0 ? '#FFFFFF' : '#0B0B0F',
            }}
          >
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] opacity-85">
                <BookOpen className="h-4 w-4" />
                <span>{article.category}</span>
                <span>·</span>
                <span>{article.reading_time_min} min read</span>
                {article.is_placeholder && (
                  <span className="rounded-full bg-[#B6F000] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0B0B0F]">
                    Draft
                  </span>
                )}
              </div>
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight">
                {article.title}
              </h2>
              <p className="mt-2 text-sm font-medium opacity-90">{article.excerpt}</p>
            </div>
            <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em]">
              Read Guide <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
