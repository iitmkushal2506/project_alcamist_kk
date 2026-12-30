import Link from 'next/link';
import type { CheckoutMode, FestivalOfferRow, PromotionRow } from '@alcamist/shared';
import { SaleCountdown } from './SaleCountdown';

/**
 * Lime #B6F000 promo marquee driven strictly by active database promotions,
 * live checkout mode, and the currently live festival offer.
 * Renders nothing when no promotion or festival offer is active.
 */
export function AnnouncementBar({
  promotions,
  liveFestivalOffer,
  checkoutMode = 'prebooking',
}: {
  promotions: PromotionRow[];
  liveFestivalOffer?: FestivalOfferRow | null;
  checkoutMode?: CheckoutMode;
}) {
  const entries: Array<{ text: string; href?: string; showCountdown?: boolean }> = [];

  if (checkoutMode === 'prebooking') {
    entries.push({
      text: 'Pre-book now · Pay later — ₹0 due today',
      href: '/#shop',
    });
  }

  if (liveFestivalOffer?.is_active) {
    const label = liveFestivalOffer.festival_name.trim() || 'Festival Sale';
    entries.push({
      text: `${label} is LIVE — Build your combo →`,
      href: '/offers',
      showCountdown: Boolean(liveFestivalOffer.ends_at),
    });
  }

  for (const promo of promotions) {
    const text = promo.announcement_text?.trim() || promo.title.trim();
    if (text.length > 0) {
      entries.push({ text });
    }
  }

  if (entries.length === 0) return null;

  const repeated = [...entries, ...entries, ...entries, ...entries];

  return (
    <div
      className="overflow-hidden bg-[#B6F000] py-2 text-[#0B0B0F]"
      role="region"
      aria-label="Store announcements"
    >
      <div className="alcamist-marquee-track items-center gap-8 text-[11px] font-bold uppercase tracking-[0.16em] sm:text-xs">
        {repeated.map((item, idx) => (
          <span key={idx} className="inline-flex shrink-0 items-center gap-8 whitespace-nowrap">
            {item.href ? (
              <Link href={item.href} className="inline-flex items-center gap-2 hover:underline">
                <span>{item.text}</span>
                {item.showCountdown && (
                  <SaleCountdown endsAt={liveFestivalOffer?.ends_at} variant="marquee" />
                )}
              </Link>
            ) : (
              <span>{item.text}</span>
            )}
            <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-[#0B0B0F]" />
          </span>
        ))}
        {repeated.map((item, idx) => (
          <span
            key={`dup-${idx}`}
            aria-hidden="true"
            className="inline-flex shrink-0 items-center gap-8 whitespace-nowrap"
          >
            {item.href ? (
              <Link href={item.href} tabIndex={-1} className="hover:underline">
                {item.text}
              </Link>
            ) : (
              <span>{item.text}</span>
            )}
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#0B0B0F]" />
          </span>
        ))}
      </div>
    </div>
  );
}
