import { AlertTriangle } from 'lucide-react';

export function PolicyPageShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-6 flex items-start gap-3 rounded-2xl bg-[#B6F000] p-4 text-xs font-medium leading-relaxed text-[#0B0B0F]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <strong>DRAFT — LEGAL REVIEW REQUIRED:</strong> This policy is a starter template for
          Alcamist and must be reviewed and customized by Indian legal counsel before going live.
        </p>
      </div>
      <h1 className="font-display text-4xl font-extrabold text-[#0B0B0F] sm:text-5xl">{title}</h1>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#0B0B0F]/85 sm:text-base">
        {children}
      </div>
    </div>
  );
}
