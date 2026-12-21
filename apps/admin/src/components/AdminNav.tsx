'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareCheck,
  Package,
  Settings,
  ShoppingCart,
  Tag,
  X,
} from 'lucide-react';
import { BRAND_NAME } from '@alcamist/shared';
import { signOutAction } from '@/app/actions';

const NAV_ITEMS = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/orders', label: 'Orders & Shipping', icon: ShoppingCart },
  { href: '/products', label: 'Products & Stock', icon: Package },
  { href: '/promotions', label: 'Promotions', icon: Tag },
  { href: '/reviews', label: 'Reviews', icon: MessageSquareCheck },
  { href: '/settings', label: 'Shipping & Settings', icon: Settings },
];

export function AdminNav({
  adminEmail,
  mockMode,
}: {
  adminEmail: string;
  mockMode: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-border-warm bg-espresso pt-[env(safe-area-inset-top)] text-cream lg:w-64 lg:border-b-0 lg:border-r">
      <div className="flex min-h-[64px] items-center justify-between gap-2 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] py-3 lg:block lg:px-5 lg:py-6">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-cream hover:bg-cream/10 lg:hidden"
            aria-label={menuOpen ? 'Close admin navigation' : 'Open admin navigation'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold tracking-tight">{BRAND_NAME} Admin</p>
            <p className="hidden text-[11px] text-cream/60 sm:block">Private Ops Console</p>
          </div>
        </div>
        {mockMode && (
          <span className="inline-flex shrink-0 rounded-full border border-amber-300/40 bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-amber-200 lg:mt-3">
            Mock Mode
          </span>
        )}
      </div>

      {/* Desktop persistent nav */}
      <nav className="hidden flex-1 flex-col space-y-1 px-3 pb-6 lg:flex" aria-label="Admin navigation">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-cream/85 transition-colors hover:bg-cream/10 hover:text-cream"
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Link>
        ))}
      </nav>

      {/* Mobile collapsible nav WITH Sign Out always reachable */}
      {menuOpen && (
        <nav
          className="border-t border-cream/10 pb-4 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-2 lg:hidden"
          aria-label="Mobile admin navigation"
        >
          <div className="flex flex-col space-y-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-cream/90 hover:bg-cream/10"
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </Link>
            ))}
          </div>
          <div className="mt-3 border-t border-cream/10 pt-3">
            <p className="truncate px-3 text-xs text-cream/65">{adminEmail}</p>
            <form action={signOutAction} className="mt-2">
              <button
                type="submit"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-cream/25 px-3 py-2 text-xs font-medium text-cream hover:bg-cream/10"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </form>
          </div>
        </nav>
      )}

      {/* Desktop sign out */}
      <div className="hidden border-t border-cream/10 p-4 lg:block">
        <p className="truncate text-xs text-cream/65">{adminEmail}</p>
        <form action={signOutAction} className="mt-3">
          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-cream/20 px-3 py-2 text-xs font-medium text-cream hover:bg-cream/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </form>
      </div>
    </aside>
  );
}
