'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { BRAND_NAME } from '@alcamist/shared/constants';
import { useCartStore } from '@/lib/cart-store';
import { useHydrated } from '@/lib/use-hydrated';

export function SiteHeader({
  showOffersLink = false,
  offersLinkLabel = 'Offers',
}: {
  showOffersLink?: boolean;
  offersLinkLabel?: string;
}) {
  const hydrated = useHydrated();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const items = useCartStore((s) => s.items);
  const combos = useCartStore((s) => s.combos);
  const openCart = useCartStore((s) => s.openCart);

  const totalCount = hydrated
    ? items.reduce((sum, item) => sum + item.quantity, 0) +
      (combos ?? []).reduce((sum, combo) => sum + combo.quantity, 0)
    : 0;

  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#0B0B0F] hover:bg-black/5 md:hidden"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link
            href="/"
            aria-label={`${BRAND_NAME} home`}
            className="inline-flex shrink-0 items-center py-1 transition-opacity hover:opacity-80"
          >
            <Image
              src="/images/alumist-logo.png"
              alt={BRAND_NAME}
              width={900}
              height={267}
              priority
              className="h-8 w-auto sm:h-9"
            />
          </Link>
        </div>

        <nav className="hidden items-center gap-7 text-sm font-bold text-[#0B0B0F] md:flex" aria-label="Primary navigation">
          <Link href="/#shop" className="py-2 hover:opacity-65">
            Shop
          </Link>
          {showOffersLink && (
            <Link
              href="/offers"
              className="inline-flex items-center rounded-full bg-[#FFD166] px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.06em] text-[#0B0B0F] transition-transform hover:scale-[1.04]"
            >
              {offersLinkLabel}
            </Link>
          )}
          <Link href="/guides" className="py-2 hover:opacity-65">
            Guides
          </Link>
          <Link href="/track-order" className="py-2 hover:opacity-65">
            Track Order
          </Link>
        </nav>

        <button
          type="button"
          onClick={openCart}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-[#0B0B0F] px-3.5 py-2 text-sm font-bold text-white transition-transform hover:scale-[1.03] active:scale-[0.98] sm:px-4"
          aria-label={`Open shopping bag (${totalCount} items)`}
        >
          <ShoppingBag className="h-4 w-4" />
          <span className="hidden sm:inline">Bag</span>
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B6F000] px-1.5 text-[11px] font-extrabold text-[#0B0B0F]">
            {totalCount}
          </span>
        </button>
      </div>

      {mobileMenuOpen && (
        <nav
          className="border-t border-black/10 bg-white pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-2 md:hidden"
          aria-label="Mobile navigation"
        >
          <div className="flex flex-col text-base font-bold text-[#0B0B0F]">
            <Link href="/#shop" onClick={() => setMobileMenuOpen(false)} className="flex min-h-[44px] items-center border-b border-black/5">
              Shop All
            </Link>
            {showOffersLink && (
              <Link
                href="/offers"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center border-b border-black/5 text-[#B57B00]"
              >
                {offersLinkLabel}
              </Link>
            )}
            <Link href="/guides" onClick={() => setMobileMenuOpen(false)} className="flex min-h-[44px] items-center border-b border-black/5">
              Guides
            </Link>
            <Link href="/track-order" onClick={() => setMobileMenuOpen(false)} className="flex min-h-[44px] items-center border-b border-black/5">
              Track Order
            </Link>
            <Link href="/contact" onClick={() => setMobileMenuOpen(false)} className="flex min-h-[44px] items-center">
              Contact &amp; Grievance
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
