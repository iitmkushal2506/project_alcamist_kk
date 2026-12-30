'use client';

import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface TimeLeft {
  expired: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalHours: number;
}

export function computeTimeLeft(endsAtIso: string, nowMs: number): TimeLeft {
  const targetMs = new Date(endsAtIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0, totalHours: 0 };
  }
  const diffMs = Math.max(0, targetMs - nowMs);
  if (diffMs <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0, totalHours: 0 };
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const totalHours = Math.floor(totalSeconds / 3600);
  return { expired: false, days, hours, minutes, seconds, totalHours };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function SaleCountdown({
  endsAt,
  variant = 'banner',
  badgeBg,
  badgeText,
}: {
  endsAt: string | null | undefined;
  variant?: 'banner' | 'popup' | 'marquee' | 'hero';
  badgeBg?: string;
  badgeText?: string;
}) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    if (!endsAt) return;
    const kick = window.setTimeout(() => setNowMs(Date.now()), 0);
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      window.clearTimeout(kick);
      window.clearInterval(id);
    };
  }, [endsAt]);

  // Avoid SSR hydration mismatch: render once mounted on client
  if (!endsAt || nowMs === null) return null;

  const left = computeTimeLeft(endsAt, nowMs);
  if (left.expired) {
    if (variant === 'marquee') return null;
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold">
        <Clock className="h-3.5 w-3.5" />
        Offer ended
      </span>
    );
  }

  if (variant === 'marquee') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#0B0B0F] px-2 py-0.5 font-mono text-[10px] font-bold text-[#B6F000]">
        {pad2(left.totalHours)}:{pad2(left.minutes)}:{pad2(left.seconds)}
      </span>
    );
  }

  if (variant === 'hero') {
    const heroBlocks =
      left.days >= 3
        ? [
            { label: 'Days', value: pad2(left.days) },
            { label: 'Hrs', value: pad2(left.hours) },
            { label: 'Min', value: pad2(left.minutes) },
            { label: 'Sec', value: pad2(left.seconds) },
          ]
        : [
            { label: 'Hrs', value: pad2(left.totalHours) },
            { label: 'Min', value: pad2(left.minutes) },
            { label: 'Sec', value: pad2(left.seconds) },
          ];

    return (
      <div
        className="inline-flex flex-col gap-2.5 rounded-2xl border-2 border-white/25 bg-[#0B0B0F]/70 px-4 py-3.5 text-white shadow-xl backdrop-blur-md sm:px-5 sm:py-4"
        aria-label="Sale countdown timer"
      >
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 shrink-0 text-[#FFD166]" />
          <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#FFD166] sm:text-xs">
            {badgeText || 'Sale ends in'}
          </span>
        </div>
        <div className="inline-flex items-center gap-2 sm:gap-3">
          {heroBlocks.map((block, idx) => (
            <div key={block.label} className="inline-flex items-center gap-2 sm:gap-3">
              <div className="min-w-[56px] rounded-xl bg-white/15 px-3 py-2 text-center sm:min-w-[68px] sm:py-2.5">
                <p className="font-mono text-2xl font-extrabold leading-none tabular-nums text-white sm:text-3xl">
                  {block.value}
                </p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white/75">
                  {block.label}
                </p>
              </div>
              {idx < heroBlocks.length - 1 && (
                <span className="font-mono text-2xl font-extrabold text-[#FFD166]">:</span>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'popup') {
    return (
      <div
        className="mt-3 inline-flex items-center gap-2 rounded-full bg-black/25 px-3.5 py-1.5 text-xs font-bold text-white"
        aria-live="off"
      >
        <Clock className="h-3.5 w-3.5 shrink-0" />
        <span>Ends in</span>
        <span
          className="rounded-full px-2 py-0.5 font-mono text-xs font-extrabold tabular-nums"
          style={{
            backgroundColor: badgeBg ?? '#FFD166',
            color: badgeText ?? '#0B0B0F',
          }}
        >
          {pad2(left.totalHours)}h : {pad2(left.minutes)}m : {pad2(left.seconds)}s
        </span>
      </div>
    );
  }

  // Banner variant: clean bold blocks for /offers hero
  const blocks =
    left.days >= 3
      ? [
          { label: 'Days', value: pad2(left.days) },
          { label: 'Hrs', value: pad2(left.hours) },
          { label: 'Min', value: pad2(left.minutes) },
          { label: 'Sec', value: pad2(left.seconds) },
        ]
      : [
          { label: 'Hrs', value: pad2(left.totalHours) },
          { label: 'Min', value: pad2(left.minutes) },
          { label: 'Sec', value: pad2(left.seconds) },
        ];

  return (
    <div className="mt-6 flex flex-col items-start gap-3.5" aria-label="Sale countdown timer">
      <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] opacity-90">
        <Clock className="h-3.5 w-3.5" />
        <span>Sale Ends In</span>
      </p>
      <div className="inline-flex items-center gap-2.5">
        {blocks.map((block, idx) => (
          <div key={block.label} className="inline-flex items-center gap-2">
            <div className="min-w-[58px] rounded-2xl border border-white/25 bg-black/25 px-3 py-2 text-center backdrop-blur-sm sm:min-w-[66px]">
              <p className="font-mono text-2xl font-extrabold leading-none tabular-nums sm:text-3xl">
                {block.value}
              </p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] opacity-75">
                {block.label}
              </p>
            </div>
            {idx < blocks.length - 1 && (
              <span className="font-mono text-xl font-extrabold opacity-60">:</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
