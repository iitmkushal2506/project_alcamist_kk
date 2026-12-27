'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Mail, X } from 'lucide-react';
import type { AlertActionOutcome } from '@/app/actions';

interface AlertActionButtonProps {
  label: string;
  confirmTitle: string;
  confirmDescription: string;
  confirmButtonLabel?: string;
  onConfirm: () => Promise<AlertActionOutcome>;
  variant?: 'primary' | 'secondary' | 'compact';
}

export function AlertActionButton({
  label,
  confirmTitle,
  confirmDescription,
  confirmButtonLabel = 'Confirm & Send',
  onConfirm,
  variant = 'secondary',
}: AlertActionButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [outcome, setOutcome] = useState<AlertActionOutcome | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pending) setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, pending]);

  const handleConfirm = () => {
    setOutcome(null);
    startTransition(async () => {
      try {
        const res = await onConfirm();
        setOutcome(res);
        setOpen(false);
        router.refresh();
      } catch (err) {
        setOutcome({
          ok: false,
          status: 'error',
          message: err instanceof Error ? err.message : 'Alert request failed.',
        });
      }
    });
  };

  const buttonClasses =
    variant === 'primary'
      ? 'inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-espresso px-4 text-xs font-semibold text-cream hover:bg-terracotta'
      : variant === 'compact'
        ? 'inline-flex min-h-[32px] items-center gap-1 rounded-full border border-border-warm bg-cream px-2.5 text-[11px] font-semibold text-espresso hover:border-espresso'
        : 'inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border-warm bg-surface px-3.5 text-xs font-semibold text-espresso hover:border-espresso';

  return (
    <div className="inline-flex flex-col items-end gap-1.5">
      <button type="button" onClick={() => setOpen(true)} className={buttonClasses}>
        <Mail className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
      </button>

      {outcome && (
        <p
          role={outcome.ok ? 'status' : 'alert'}
          className={`max-w-xs rounded-xl px-2.5 py-1.5 text-[11px] font-medium ${
            outcome.status === 'sent'
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              : outcome.status === 'skipped'
                ? 'bg-amber-50 text-amber-900 border border-amber-200'
                : 'bg-red-50 text-red-900 border border-red-200'
          }`}
        >
          {outcome.status === 'sent' && <CheckCircle2 className="mr-1 inline h-3 w-3" />}
          {outcome.message}
        </p>
      )}

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="alert-confirm-title"
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            onClick={() => {
              if (!pending) setOpen(false);
            }}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-border-warm bg-white p-5 text-left text-espresso shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <h2 id="alert-confirm-title" className="text-lg font-semibold text-espresso">
                {confirmTitle}
              </h2>
              <button
                type="button"
                disabled={pending}
                onClick={() => setOpen(false)}
                aria-label="Close confirmation dialog"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-espresso/60 hover:bg-cream hover:text-espresso disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-espresso/75">{confirmDescription}</p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={pending}
                onClick={() => setOpen(false)}
                className="min-h-[42px] rounded-full border border-border-warm bg-white px-5 text-xs font-semibold text-espresso hover:border-espresso disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={handleConfirm}
                className="min-h-[42px] rounded-full bg-espresso px-5 text-xs font-semibold text-white hover:bg-terracotta disabled:opacity-60"
              >
                {pending ? 'Sending...' : confirmButtonLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
