import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { canonicalUrl } from '@/lib/site-url';

export interface BreadcrumbItem {
  name: string;
  href: string;
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: canonicalUrl(item.href),
    })),
  };
}

export function Breadcrumbs({
  items,
  tone = 'dark',
}: {
  items: BreadcrumbItem[];
  tone?: 'dark' | 'light';
}) {
  const jsonLd = buildBreadcrumbJsonLd(items);
  const textClass = tone === 'light' ? 'text-white/80' : 'text-[#0B0B0F]/65';
  const currentClass = tone === 'light' ? 'text-white' : 'text-[#0B0B0F]';
  const hoverClass = tone === 'light' ? 'hover:text-white' : 'hover:text-[#0B0B0F]';

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav aria-label="Breadcrumb" className={`text-xs font-semibold ${textClass}`}>
        <ol className="flex flex-wrap items-center gap-1.5">
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1;
            return (
              <li key={`${item.href}-${idx}`} className="inline-flex items-center gap-1.5">
                {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />}
                {isLast ? (
                  <span aria-current="page" className={`font-bold ${currentClass}`}>
                    {item.name}
                  </span>
                ) : (
                  <Link href={item.href} className={`underline-offset-2 transition-colors hover:underline ${hoverClass}`}>
                    {item.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
