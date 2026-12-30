'use client';

import { useState } from 'react';
import {
  FESTIVAL_PRESETS,
  FESTIVAL_THEMES,
  type FestivalOfferRow,
  type FestivalThemeKey,
} from '@alcamist/shared';
import { updateFestivalOfferAction } from '@/app/actions';
import { ConfirmActionForm } from '@/components/ConfirmActionForm';

function toLocalDateTimeInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function addHoursToLocalInput(hours: number): string {
  const target = new Date(Date.now() + hours * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}T${pad(target.getHours())}:${pad(target.getMinutes())}`;
}

export function FestivalOfferForm({ offer }: { offer: FestivalOfferRow }) {
  const [festivalName, setFestivalName] = useState(offer.festival_name);
  const [headline, setHeadline] = useState(offer.headline);
  const [subheadline, setSubheadline] = useState(offer.subheadline);
  const [badgeText, setBadgeText] = useState(offer.badge_text);
  const [themeKey, setThemeKey] = useState<FestivalThemeKey>(offer.theme_key);
  const [endsAt, setEndsAt] = useState(toLocalDateTimeInput(offer.ends_at));

  const theme = FESTIVAL_THEMES[themeKey] ?? FESTIVAL_THEMES['new-year'];

  const applyPreset = (preset: (typeof FESTIVAL_PRESETS)[number]) => {
    setFestivalName(preset.festivalName);
    setHeadline(preset.headline);
    setSubheadline(preset.subheadline);
    setBadgeText(preset.badgeText);
    setThemeKey(preset.themeKey);
  };

  return (
    <div className="space-y-5">
      {/* One-click festival presets for effortless switching throughout the year */}
      <div className="rounded-2xl border border-border-warm bg-surface p-4 sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-espresso/60">
          Quick Festival Switch (1-click auto-fill)
        </p>
        <p className="mt-1 text-xs text-espresso/65">
          Tap any festival below to fill in the title, message, and colour theme automatically —
          then review and click <strong>Save Festival Settings</strong> below.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {FESTIVAL_PRESETS.map((preset) => {
            const presetTheme = FESTIVAL_THEMES[preset.themeKey];
            const isActive = festivalName === preset.festivalName;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'border-espresso bg-espresso text-cream'
                    : 'border-border-warm bg-white text-espresso hover:border-espresso'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: presetTheme.swatchHex }}
                />
                {preset.festivalName.replace(/\s*Sale$/i, '')}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live mini-preview */}
      <div
        className="overflow-hidden rounded-2xl p-5 text-white shadow-sm"
        style={{ background: theme.gradient }}
      >
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-75">
          Live Banner Preview
        </p>
        {badgeText && (
          <span
            className="mt-2 inline-flex rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em]"
            style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
          >
            {badgeText}
          </span>
        )}
        <p className="mt-2 text-2xl font-bold tracking-tight">{headline || 'Festival Sale'}</p>
        {subheadline && <p className="mt-1 text-xs opacity-85">{subheadline}</p>}
      </div>

      <ConfirmActionForm
        action={updateFestivalOfferAction}
        confirmTitle="Save Festival Page Settings?"
        confirmDescription="These changes will update the live Offers page, header button, and pop-up shown to visitors."
        confirmButtonLabel="Confirm & Save Changes"
        className="grid gap-4 rounded-2xl border border-border-warm bg-surface p-4 sm:grid-cols-2 sm:p-5"
      >
        <label className="text-xs sm:col-span-1">
          <span className="font-semibold text-espresso">Festival Name (shown on top bar button) *</span>
          <input
            type="text"
            name="festivalName"
            required
            value={festivalName}
            onChange={(e) => setFestivalName(e.target.value)}
            placeholder="e.g. New Year Sale or Diwali Sale"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 text-base"
          />
        </label>

        <label className="text-xs sm:col-span-1">
          <span className="font-semibold text-espresso">Small Badge Text</span>
          <input
            type="text"
            name="badgeText"
            value={badgeText}
            onChange={(e) => setBadgeText(e.target.value)}
            placeholder="e.g. Limited Time · New Year Offer"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 text-base"
          />
        </label>

        <label className="text-xs sm:col-span-2">
          <span className="font-semibold text-espresso">Big Headline *</span>
          <input
            type="text"
            name="headline"
            required
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="e.g. New Year Freshness Sale"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 text-base"
          />
        </label>

        <label className="text-xs sm:col-span-2">
          <span className="font-semibold text-espresso">Short Description</span>
          <textarea
            name="subheadline"
            rows={2}
            value={subheadline}
            onChange={(e) => setSubheadline(e.target.value)}
            placeholder="Tell customers what they can pick and save."
            className="mt-1 w-full rounded-xl border border-border-warm bg-white px-3 py-2 text-base"
          />
        </label>

        <div className="sm:col-span-2">
          <p className="text-xs font-semibold text-espresso">Pick Colour Theme</p>
          <input type="hidden" name="themeKey" value={themeKey} />
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Object.values(FESTIVAL_THEMES).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setThemeKey(opt.key)}
                className={`flex min-h-[44px] items-center gap-2 rounded-xl border-2 px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  themeKey === opt.key
                    ? 'border-espresso bg-cream text-espresso'
                    : 'border-border-warm bg-white text-espresso/80 hover:border-espresso/40'
                }`}
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                  style={{ backgroundColor: opt.swatchHex }}
                />
                <span className="truncate">{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs sm:col-span-1">
          <span className="font-semibold text-espresso">Sale Countdown / End Date &amp; Time (optional)</span>
          <div className="mt-1 flex items-center gap-2">
            <input
              type="datetime-local"
              name="endsAt"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-border-warm bg-white px-3 text-base"
            />
            {endsAt && (
              <button
                type="button"
                onClick={() => setEndsAt('')}
                className="min-h-[44px] shrink-0 rounded-xl border border-border-warm bg-white px-3 text-xs font-semibold text-espresso hover:border-espresso"
              >
                Clear
              </button>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[
              { label: '24h', hours: 24 },
              { label: '48h', hours: 48 },
              { label: '72h', hours: 72 },
              { label: '7 Days', hours: 168 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setEndsAt(addHoursToLocalInput(preset.hours))}
                className="min-h-[34px] rounded-full border border-espresso/25 bg-white px-3 text-[11px] font-semibold text-espresso hover:bg-espresso hover:text-cream"
              >
                +{preset.label}
              </button>
            ))}
          </div>
          <span className="mt-1 block text-[11px] text-espresso/60">
            Tap a quick button (e.g. +48h) to show a live ticking countdown on the marquee, pop-up,
            and Offers page — then click <strong>Save Festival Settings</strong>.
          </span>
        </div>

        <div className="flex flex-col justify-center gap-2 sm:col-span-1">
          <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-semibold text-espresso">
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={offer.is_active}
              className="h-4 w-4"
            />
            Turn Festival Offers ON (Live on website)
          </label>
          <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-semibold text-espresso">
            <input
              type="checkbox"
              name="showPopup"
              defaultChecked={offer.show_popup}
              className="h-4 w-4"
            />
            Show Pop-up when visitors open the website
          </label>
          <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-semibold text-espresso">
            <input
              type="checkbox"
              name="showHeaderLink"
              defaultChecked={offer.show_header_link}
              className="h-4 w-4"
            />
            Show festival button in top website menu
          </label>
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            className="min-h-[46px] rounded-full bg-espresso px-6 py-2.5 text-sm font-semibold text-cream hover:bg-terracotta"
          >
            Save Festival Settings
          </button>
        </div>
      </ConfirmActionForm>
    </div>
  );
}
