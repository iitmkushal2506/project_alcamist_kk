import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { getPublishedArticles } from '@/lib/catalog';
import { getArticleCoverPhoto, getProductFrameBg } from '@/lib/product-photos';
import { canonicalUrl, getSiteUrl } from '@/lib/site-url';
import { Breadcrumbs } from '@/components/Breadcrumbs';

const siteUrl = getSiteUrl();
const GUIDES_TITLE = 'Potassium Alum & Phitkari Care Guides';
const GUIDES_DESC =
  'Plain-language guides on potassium alum (phitkari), deodorants vs antiperspirants, spray deo tips, patch testing, and humid-weather storage habits.';
const GUIDES_OG = `${siteUrl}/images/og/og-guides.jpg`;

export const metadata: Metadata = {
  title: GUIDES_TITLE,
  description: GUIDES_DESC,
  alternates: {
    canonical: canonicalUrl('/guides'),
  },
  openGraph: {
    title: `${GUIDES_TITLE} | Alumist`,
    description: GUIDES_DESC,
    url: canonicalUrl('/guides'),
    type: 'website',
    locale: 'en_IN',
    siteName: 'Alumist',
    images: [{ url: GUIDES_OG, width: 1200, height: 630, alt: 'Alumist potassium alum and phitkari care guides' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${GUIDES_TITLE} | Alumist`,
    description: GUIDES_DESC,
    images: [{ url: GUIDES_OG, alt: 'Alumist potassium alum and phitkari care guides' }],
  },
};

export const revalidate = 300;

const CARD_PALETTE = [
  { bg: '#1F5BFF', text: '#FFFFFF' },
  { bg: '#00C2B8', text: '#0B0B0F' },
  { bg: '#FF8A00', text: '#0B0B0F' },
  { bg: '#00875A', text: '#FFFFFF' },
  { bg: '#6B2BD9', text: '#FFFFFF' },
  { bg: '#FF4D5A', text: '#0B0B0F' },
];

export default async function GuidesPage() {
  const articles = await getPublishedArticles();

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="mb-5">
        <Breadcrumbs
          items={[
            { name: 'Home', href: '/' },
            { name: 'Care Guides', href: '/guides' },
          ]}
        />
      </div>
      <p className="inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
        Care Guides
      </p>
      <h1 className="mt-3 font-display text-4xl font-extrabold text-[#0B0B0F] sm:text-6xl">
        Short reads, zero fluff.
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#0B0B0F]/70 sm:text-base">
        Plain-language guides covering potassium alum chemistry, everyday usage, spray vs stick
        formats, patch testing, and keeping solid products dry in humid weather.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {articles.map((article, idx) => {
          const palette = CARD_PALETTE[idx % CARD_PALETTE.length]!;
          const cover = getArticleCoverPhoto(article.slug);
          return (
            <Link
              key={article.id}
              href={`/guides/${article.slug}`}
              className="group flex flex-col justify-between overflow-hidden rounded-[2rem] transition-transform duration-300 hover:-translate-y-1"
              style={{
                backgroundColor: palette.bg,
                color: palette.text,
              }}
            >
              <div
                className="relative aspect-[4/3] w-full overflow-hidden"
                style={{ backgroundColor: getProductFrameBg(cover.src) }}
              >
                <Image
                  src={cover.src}
                  alt={cover.alt}
                  fill
                  sizes="(max-width: 768px) 94vw, 520px"
                  className="object-contain object-center transition-transform duration-500 [@media(hover:hover)]:group-hover:scale-[1.03]"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] opacity-85">
                    <BookOpen className="h-4 w-4" />
                    <span>{article.category}</span>
                    <span>·</span>
                    <span>{article.reading_time_min} min read</span>
                  </div>
                  <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
                    {article.title}
                  </h2>
                  <p className="mt-2 text-sm font-medium opacity-90">{article.excerpt}</p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em]">
                  Read Guide <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
