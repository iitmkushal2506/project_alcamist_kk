'use client';

import { useEffect, useState, useTransition } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

interface ChangeEntry {
  label: string;
  before?: string;
  after: string;
}

function humanizeFieldName(name: string): string {
  const map: Record<string, string> = {
    stockQty: 'Stock Qty',
    priceRupees: 'Price (₹)',
    mrpRupees: 'MRP (₹)',
    altText: 'Image Alt Text',
    image: 'Image File',
    note: 'Status Note',
    status: 'New Status',
    deliveryPersonName: 'Delivery Person',
    deliveryPersonPhone: 'Delivery Phone',
    expectedDeliveryTime: 'Expected Time',
    pincodes: 'PIN Codes',
    pincode: 'PIN Code',
    nextActive: 'Active Status',
    decision: 'Moderation Decision',
    title: 'Promotion Title',
    code: 'Promo Code',
    announcementText: 'Announcement Text',
    discountType: 'Discount Type',
    discountValue: 'Discount Value',
    minOrderRupees: 'Min Order (₹)',
    maxDiscountRupees: 'Max Discount (₹)',
    showInAnnouncementBar: 'Show in Announcement Bar',
    isActive: 'Active',
    freeShippingThresholdRupees: 'Free Delivery Threshold (₹)',
    flatShippingFeeRupees: 'Flat Delivery Fee (₹)',
    taxEnabled: 'Enable Tax',
    taxLabel: 'Tax Label',
    taxRatePercent: 'Tax Rate (%)',
    taxInclusive: 'Tax-Inclusive Pricing',
    sellerLegalName: 'Seller Legal Name',
    sellerAddress: 'Registered Address',
    supportPhone: 'Support Phone',
    supportEmail: 'Support Email',
    grievanceOfficerName: 'Grievance Officer Name',
    grievanceOfficerContact: 'Grievance Officer Contact',
    name: 'Product Name',
    slug: 'URL Slug',
    subtitle: 'Subtitle',
    category: 'Category',
    description: 'Description',
    ingredients: 'Ingredients',
    countryOfOrigin: 'Country of Origin',
    isBestseller: 'Bestseller Badge',
    variantTitle: 'First Variant Name',
    variantSku: 'SKU',
    packQuantity: 'Pack Quantity',
    netWeightG: 'Net Weight (g/ml)',
    variantGroup: 'Variant Group',
    sku: 'SKU',
    target: 'Apply Image To',
    setAsActive: 'Set as Active Photo Immediately',
  };
  if (map[name]) return map[name];
  return name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replaceAll('_', ' ')
    .replace(/^./, (c) => c.toUpperCase());
}

function formatBoolLabel(value: boolean): string {
  return value ? 'Yes' : 'No';
}

function extractFormChanges(
  form: HTMLFormElement,
  submitter: HTMLButtonElement | HTMLInputElement | null,
): { formData: FormData; changes: ChangeEntry[]; noFieldDiff: boolean } {
  const formData = new FormData(form);
  if (submitter && submitter.name) {
    formData.set(submitter.name, submitter.value);
  }

  const changes: ChangeEntry[] = [];
  const elements = Array.from(form.elements);

  for (const el of elements) {
    if (
      !(el instanceof HTMLInputElement) &&
      !(el instanceof HTMLTextAreaElement) &&
      !(el instanceof HTMLSelectElement)
    ) {
      continue;
    }
    const name = el.name;
    if (!name || el instanceof HTMLInputElement && el.type === 'hidden') continue;
    if (el instanceof HTMLInputElement && el.type === 'submit') continue;

    const label = el.dataset.confirmLabel || humanizeFieldName(name);

    if (el instanceof HTMLInputElement && el.type === 'checkbox') {
      if (el.checked !== el.defaultChecked) {
        changes.push({
          label,
          before: formatBoolLabel(el.defaultChecked),
          after: formatBoolLabel(el.checked),
        });
      }
      continue;
    }

    if (el instanceof HTMLInputElement && el.type === 'file') {
      const file = el.files?.[0];
      if (file) {
        const kb = Math.max(1, Math.round(file.size / 1024));
        changes.push({ label, after: `${file.name} (${kb} KB)` });
      }
      continue;
    }

    if (el instanceof HTMLSelectElement) {
      const initialOpt = Array.from(el.options).find((o) => o.defaultSelected) ?? el.options[0];
      const currentOpt = el.options[el.selectedIndex];
      const initialVal = initialOpt?.value ?? '';
      const currentVal = currentOpt?.value ?? '';
      if (currentVal !== initialVal) {
        changes.push({
          label,
          before: initialOpt?.text || '(empty)',
          after: currentOpt?.text || '(empty)',
        });
      }
      continue;
    }

    const beforeVal = el.defaultValue.trim();
    const afterVal = el.value.trim();
    if (afterVal !== beforeVal) {
      changes.push({
        label,
        before: beforeVal || '(empty)',
        after: afterVal || '(empty)',
      });
    }
  }

  if (submitter && submitter.name) {
    const label = submitter.dataset.confirmLabel || humanizeFieldName(submitter.name);
    const displayVal =
      submitter.textContent?.trim() || submitter.value.replaceAll('_', ' ');
    changes.push({ label, after: displayVal });
  }

  return { formData, changes, noFieldDiff: changes.length === 0 };
}

export function ConfirmActionForm({
  action,
  confirmTitle = 'Confirm Changes',
  confirmDescription,
  confirmButtonLabel = 'Confirm & Save',
  destructive = false,
  className,
  children,
}: {
  action: (formData: FormData) => void | Promise<void>;
  confirmTitle?: string;
  confirmDescription?: string;
  confirmButtonLabel?: string;
  destructive?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pendingData, setPendingData] = useState<FormData | null>(null);
  const [changes, setChanges] = useState<ChangeEntry[]>([]);
  const [noDiffNote, setNoDiffNote] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!dialogOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pending) {
        setDialogOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialogOpen, pending]);

  useEffect(() => {
    if (!savedMsg) return;
    const t = window.setTimeout(() => setSavedMsg(null), 3500);
    return () => window.clearTimeout(t);
  }, [savedMsg]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;

    const nativeEvent = e.nativeEvent as SubmitEvent;
    const submitter =
      nativeEvent.submitter instanceof HTMLButtonElement ||
      nativeEvent.submitter instanceof HTMLInputElement
        ? nativeEvent.submitter
        : null;

    const result = extractFormChanges(form, submitter);
    setPendingData(result.formData);
    setChanges(result.changes);
    setNoDiffNote(result.noFieldDiff);
    setErrorMsg(null);
    setSavedMsg(null);
    setDialogOpen(true);
  };

  const handleConfirm = () => {
    if (!pendingData) return;
    setErrorMsg(null);
    startTransition(async () => {
      try {
        await action(pendingData);
        setDialogOpen(false);
        setPendingData(null);
        setSavedMsg('Changes saved.');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not save changes.');
      }
    });
  };

  return (
    <>
      <form onSubmit={handleSubmit} className={className}>
        {children}
      </form>

      {savedMsg && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-[90] flex items-center gap-2 rounded-full border border-emerald-700/20 bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {dialogOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-action-title"
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            onClick={() => {
              if (!pending) setDialogOpen(false);
            }}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-border-warm bg-white p-5 text-espresso shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {destructive && (
                  <AlertTriangle className="h-5 w-5 shrink-0 text-terracotta" />
                )}
                <h2 id="confirm-action-title" className="text-lg font-semibold text-espresso">
                  {confirmTitle}
                </h2>
              </div>
              <button
                type="button"
                disabled={pending}
                onClick={() => setDialogOpen(false)}
                aria-label="Close confirmation dialog"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-espresso/60 hover:bg-cream hover:text-espresso disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {confirmDescription && (
              <p className="mt-2 text-xs leading-relaxed text-espresso/75">{confirmDescription}</p>
            )}

            <div className="mt-4 max-h-64 overflow-y-auto rounded-xl border border-border-warm bg-cream/60 p-3.5 text-xs">
              {changes.length > 0 ? (
                <ul className="space-y-2">
                  {changes.map((entry, idx) => (
                    <li
                      key={`${entry.label}-${idx}`}
                      className="flex flex-col gap-0.5 border-b border-border-warm/70 pb-2 last:border-b-0 last:pb-0"
                    >
                      <span className="font-semibold text-espresso">{entry.label}</span>
                      {entry.before !== undefined ? (
                        <span className="break-words text-espresso/80">
                          <span className="line-through opacity-60">{entry.before}</span>{' '}
                          <span className="font-semibold text-espresso">→ {entry.after}</span>
                        </span>
                      ) : (
                        <span className="break-words font-semibold text-espresso">
                          {entry.after}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-espresso/75">
                  {noDiffNote
                    ? 'Confirm you want to apply this action.'
                    : 'Review details before confirming.'}
                </p>
              )}
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
              >
                {errorMsg}
              </p>
            )}

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={pending}
                onClick={() => setDialogOpen(false)}
                className="min-h-[44px] rounded-full border border-border-warm bg-white px-5 text-xs font-semibold text-espresso hover:border-espresso disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={handleConfirm}
                className={`min-h-[44px] rounded-full px-5 text-xs font-semibold text-white transition-colors disabled:opacity-60 ${
                  destructive
                    ? 'bg-red-700 hover:bg-red-800'
                    : 'bg-espresso hover:bg-terracotta'
                }`}
              >
                {pending ? 'Saving...' : confirmButtonLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
