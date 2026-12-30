'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, Gift, X } from 'lucide-react';
import type { CheckoutMode, ComboOfferRow, FestivalOfferRow } from '@alcamist/shared';
import { formatInr } from '@alcamist/shared/money';
import { describeComboSlots, getFestivalTheme } from '@alcamist/shared/offers';
import { getComboPosterPhoto } from '@/lib/product-photos';
import { SaleCountdown } from './SaleCountdown';

const SUPPRESSED_PATHS = ['/offers', '/checkout', '/order-success', '/track-order'];

export function FestivalOfferPopup({
  offer,
  combos,
  checkoutMode = 'prebooking',
}: {
  offer: FestivalOfferRow;
  combos: ComboOfferRow[];
  checkoutMode?: CheckoutMode;
}) {
  const isPrebooking = checkoutMode === 'prebooking';
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const storageKey = `alumist_offer_popup_seen:${offer.id}:${offer.updated_at}`;
  const isSuppressedPath = SUPPRESSED_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  useEffect(() => {
    if (!offer.is_active || !offer.show_popup || combos.length === 0 || isSuppressedPath) {
      return;
    }
    try {
      if (window.sessionStorage.getItem(storageKey) === '1') {
        return;
      }
    } catch {
      // ignore storage restrictions
    }

    const timer = window.setTimeout(() => setOpen(true), 650);
    return () => window.clearTimeout(timer);
  }, [offer.is_active, offer.show_popup, combos.length, isSuppressedPath, storageKey]);

  const dismiss = () => {
    setOpen(false);
    try {
      window.sessionStorage.setItem(storageKey, '1');
    } catch {
      // ignore storage restrictions
    }
  };

  if (!open || isSuppressedPath) return null;

  const theme = getFestivalTheme(offer.theme_key);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="festival-offer-popup-title"
    >
      <div
        onClick={dismiss}
        className="alcamist-backdrop-in fixed inset-0 bg-[#0B0B0F]/65 backdrop-blur-[2px]"
      />

      <div
        className="relative z-10 w-full max-w-md overflow-hidden rounded-[2rem] shadow-2xl"
        style={{ background: theme.gradient, color: theme.text }}
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close offer pop-up"
          className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/25 text-white transition-colors hover:bg-black/45"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="p-6 sm:p-7">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em]"
            style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
          >
            <Gift className="h-3.5 w-3.5" />
            {offer.badge_text || offer.festival_name}
          </span>

          <h2
            id="festival-offer-popup-title"
            className="mt-3 font-display text-3xl font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-4xl"
          >
            {offer.headline}
          </h2>

          <SaleCountdown
            endsAt={offer.ends_at}
            variant="popup"
            badgeBg={theme.badgeBg}
            badgeText={theme.badgeText}
          />

          {isPrebooking && (
            <div className="mt-3 rounded-2xl border border-[#B6F000]/50 bg-[#B6F000] px-3.5 py-2 text-center text-xs font-extrabold uppercase tracking-[0.06em] text-[#0B0B0F]">
              Pre-book now · Pay later · ₹0 due today
            </div>
          )}

          {offer.subheadline && (
            <p className="mt-2 text-xs font-medium leading-relaxed sm:text-sm" style={{ color: theme.mutedText }}>
              {offer.subheadline}
            </p>
          )}

          <div className="mt-5 space-y-2.5">
            {combos.slice(0, 3).map((combo) => {
              const poster = getComboPosterPhoto(
                `${combo.slug} ${combo.title}`,
                combo.slots.map((s) => s.category),
              );
              return (
                <Link
                  key={combo.id}
                  href={`/offers#${combo.slug}`}
                  onClick={dismiss}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-white/12 p-2.5 pr-3.5 text-left transition-colors hover:bg-white/20"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {poster && (
                      <div className="relative aspect-[3/4] w-11 shrink-0 overflow-hidden rounded-xl border border-white/20 bg-[#ECE5D8]">
                        <Image
                          src={poster.src}
                          alt={poster.alt}
                          fill
                          sizes="44px"
                          className="object-cover object-center"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold">{combo.title}</p>
                      <p className="truncate text-[11px]" style={{ color: theme.mutedText }}>
                        {describeComboSlots(combo.slots)}
                      </p>
                    </div>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-3 py-1 font-display text-base font-extrabold"
                    style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
                  >
                    {formatInr(Number(combo.combo_price_paise))}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="mt-5 flex flex-col gap-2">
            <Link
              href="/offers"
              onClick={dismiss}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold uppercase tracking-[0.08em] transition-transform hover:scale-[1.02]"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
            >
              Build Your Combo <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={dismiss}
              className="min-h-[44px] w-full rounded-full text-xs font-bold opacity-80 hover:opacity-100"
            >
              Maybe later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
