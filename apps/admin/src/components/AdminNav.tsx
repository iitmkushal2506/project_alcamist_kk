'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  Gift,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquareCheck,
  Package,
  Settings,
  ShoppingCart,
  Tag,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BRAND_NAME } from '@alcamist/shared';
import { signOutAction } from '@/app/actions';

const NAV_ITEMS = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/orders', label: 'Orders', icon: ShoppingCart, hasBadge: true },
  { href: '/products', label: 'Products & Stock', icon: Package },
  { href: '/pincodes', label: 'PIN Codes', icon: MapPin },
  { href: '/offers', label: 'Festival Offers', icon: Gift },
  { href: '/promotions', label: 'Promotions', icon: Tag },
  { href: '/reviews', label: 'Reels & Reviews', icon: MessageSquareCheck },
  { href: '/settings', label: 'Delivery & Settings', icon: Settings },
];

function playAlertChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore autoplay/audio restrictions
  }
}

export function AdminNav({
  adminEmail,
  mockMode,
  initialNewOrdersCount,
}: {
  adminEmail: string;
  mockMode: boolean;
  initialNewOrdersCount?: number;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [newOrdersCount, setNewOrdersCount] = useState(initialNewOrdersCount ?? 0);

  const isNavActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  const [browserAlerts, setBrowserAlerts] = useState(false);
  const [soundAlerts, setSoundAlerts] = useState(false);
  const prevCountRef = useRef(initialNewOrdersCount ?? 0);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        setBrowserAlerts(window.localStorage.getItem('alumist_admin_browser_alerts') === '1');
        setSoundAlerts(window.localStorage.getItem('alumist_admin_sound_alerts') === '1');
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch('/api/orders/summary', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { newOrdersCount?: number };
        const nextCount = typeof data.newOrdersCount === 'number' ? data.newOrdersCount : 0;
        if (!active) return;

        if (nextCount > prevCountRef.current) {
          if (soundAlerts) playAlertChime();
          if (
            browserAlerts &&
            typeof Notification !== 'undefined' &&
            Notification.permission === 'granted'
          ) {
            new Notification(`${BRAND_NAME} Admin`, {
              body: `New paid order received (${nextCount} ready to process).`,
            });
          }
        }
        prevCountRef.current = nextCount;
        setNewOrdersCount(nextCount);
      } catch {
        // ignore transient poll failures
      }
    };

    if (initialNewOrdersCount === undefined) {
      void poll();
    }
    const interval = window.setInterval(() => {
      void poll();
    }, 30_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [browserAlerts, soundAlerts, initialNewOrdersCount]);

  const toggleBrowserAlerts = async () => {
    if (!browserAlerts) {
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        await Notification.requestPermission().catch(() => undefined);
      }
      setBrowserAlerts(true);
      try {
        window.localStorage.setItem('alumist_admin_browser_alerts', '1');
      } catch {
        // ignore
      }
    } else {
      setBrowserAlerts(false);
      try {
        window.localStorage.setItem('alumist_admin_browser_alerts', '0');
      } catch {
        // ignore
      }
    }
  };

  const toggleSoundAlerts = () => {
    const next = !soundAlerts;
    setSoundAlerts(next);
    if (next) playAlertChime();
    try {
      window.localStorage.setItem('alumist_admin_sound_alerts', next ? '1' : '0');
    } catch {
      // ignore
    }
  };

  const renderBadge = () =>
    newOrdersCount > 0 ? (
      <span
        aria-label={`${newOrdersCount} new paid orders`}
        className="ml-auto inline-flex min-w-[22px] items-center justify-center rounded-full bg-terracotta px-1.5 py-0.5 text-[11px] font-bold text-white"
      >
        {newOrdersCount}
      </span>
    ) : null;

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-border-warm bg-espresso pt-[env(safe-area-inset-top)] text-cream lg:sticky lg:top-0 lg:h-[100dvh] lg:w-64 lg:overflow-y-auto lg:border-b-0 lg:border-r">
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
            Sandbox
          </span>
        )}
        {!mockMode && newOrdersCount > 0 && (
          <Link
            href="/orders"
            className="inline-flex shrink-0 rounded-full bg-terracotta px-2.5 py-1 text-[11px] font-bold text-white lg:hidden"
          >
            {newOrdersCount} new
          </Link>
        )}
      </div>

      {/* Desktop persistent nav */}
      <nav className="hidden flex-1 flex-col space-y-1 px-3 pb-6 lg:flex" aria-label="Admin navigation">
        {NAV_ITEMS.map(({ href, label, icon: Icon, hasBadge }) => {
          const active = isNavActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'bg-cream text-espresso font-semibold'
                  : 'text-cream/85 hover:bg-cream/10 hover:text-cream'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
              {hasBadge && renderBadge()}
            </Link>
          );
        })}

        <div className="mt-4 space-y-1.5 border-t border-cream/10 pt-4">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-cream/50">
            New Order Alerts (30s)
          </p>
          <button
            type="button"
            onClick={() => void toggleBrowserAlerts()}
            className="inline-flex min-h-[40px] w-full items-center gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-cream/80 hover:bg-cream/10"
          >
            {browserAlerts ? <Bell className="h-3.5 w-3.5 text-emerald-300" /> : <BellOff className="h-3.5 w-3.5" />}
            Browser alert: {browserAlerts ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={toggleSoundAlerts}
            className="inline-flex min-h-[40px] w-full items-center gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-cream/80 hover:bg-cream/10"
          >
            {soundAlerts ? <Volume2 className="h-3.5 w-3.5 text-emerald-300" /> : <VolumeX className="h-3.5 w-3.5" />}
            Sound alert: {soundAlerts ? 'On' : 'Off'}
          </button>
        </div>
      </nav>

      {/* Mobile collapsible nav WITH Sign Out always reachable */}
      {menuOpen && (
        <nav
          className="border-t border-cream/10 pb-4 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-2 lg:hidden"
          aria-label="Mobile admin navigation"
        >
          <div className="flex flex-col space-y-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon, hasBadge }) => {
              const active = isNavActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium ${
                    active ? 'bg-cream font-semibold text-espresso' : 'text-cream/90 hover:bg-cream/10'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                  {hasBadge && renderBadge()}
                </Link>
              );
            })}
          </div>
          <div className="mt-3 flex gap-2 border-t border-cream/10 pt-3">
            <button
              type="button"
              onClick={() => void toggleBrowserAlerts()}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-cream/20 px-2 text-xs text-cream"
            >
              {browserAlerts ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
              {browserAlerts ? 'Alert On' : 'Alert Off'}
            </button>
            <button
              type="button"
              onClick={toggleSoundAlerts}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-cream/20 px-2 text-xs text-cream"
            >
              {soundAlerts ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              {soundAlerts ? 'Sound On' : 'Sound Off'}
            </button>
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
