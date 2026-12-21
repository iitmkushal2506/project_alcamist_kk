import type { PromotionRow } from '@alcamist/shared';

/**
 * Lime #B6F000 promo marquee driven strictly by active database promotions.
 * Renders nothing when no promotion is active in admin/DB (never invents offers).
 */
export function AnnouncementBar({ promotions }: { promotions: PromotionRow[] }) {
  const messages = promotions
    .map((p) => p.announcement_text?.trim() || p.title)
    .filter((t) => t.length > 0);

  if (messages.length === 0) return null;

  const repeated = [...messages, ...messages, ...messages, ...messages];

  return (
    <div
      className="overflow-hidden bg-[#B6F000] py-2 text-[#0B0B0F]"
      role="region"
      aria-label="Store announcements"
    >
      <div className="alcamist-marquee-track items-center gap-8 text-[11px] font-bold uppercase tracking-[0.16em] sm:text-xs">
        {repeated.map((text, idx) => (
          <span key={idx} className="inline-flex shrink-0 items-center gap-8 whitespace-nowrap">
            <span>{text}</span>
            <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-[#0B0B0F]" />
          </span>
        ))}
        {repeated.map((text, idx) => (
          <span
            key={`dup-${idx}`}
            aria-hidden="true"
            className="inline-flex shrink-0 items-center gap-8 whitespace-nowrap"
          >
            <span>{text}</span>
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#0B0B0F]" />
          </span>
        ))}
      </div>
    </div>
  );
}
