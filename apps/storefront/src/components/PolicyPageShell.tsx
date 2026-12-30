import { Info } from 'lucide-react';
import { Breadcrumbs, type BreadcrumbItem } from './Breadcrumbs';

export function PolicyPageShell({
  title,
  lastUpdated,
  breadcrumbs,
  children,
}: {
  title: string;
  lastUpdated?: string;
  breadcrumbs?: BreadcrumbItem[];
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <div className="mb-5">
          <Breadcrumbs items={breadcrumbs} />
        </div>
      )}
      <h1 className="font-display text-4xl font-extrabold text-[#0B0B0F] sm:text-5xl">{title}</h1>
      {lastUpdated && (
        <p className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#0B0B0F]/60">
          Last updated: {lastUpdated}
        </p>
      )}
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#0B0B0F]/85 sm:text-base">
        {children}
      </div>
      <div className="mt-10 flex items-start gap-2.5 rounded-2xl border border-black/10 bg-[#F5F5F7] p-4 text-xs leading-relaxed text-[#0B0B0F]/70">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Note: This policy is provided for general operational clarity and should be reviewed by a
          qualified Indian lawyer to ensure full compliance with your registered business structure.
        </p>
      </div>
    </div>
  );
}
