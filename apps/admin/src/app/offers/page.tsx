import { Copy, ExternalLink, Pencil } from 'lucide-react';
import {
  describeComboSlots,
  formatInr,
  type ComboOfferRow,
  type FestivalOfferRow,
} from '@alcamist/shared';
import {
  deleteComboOfferAction,
  duplicateComboOfferAction,
  toggleComboOfferActiveAction,
  toggleFestivalOfferLiveAction,
  toggleFestivalPopupAction,
  updateComboPriceQuickAction,
} from '@/app/actions';
import { AdminShell } from '@/components/AdminShell';
import { ComboEditorForm } from '@/components/ComboEditorForm';
import { ConfirmActionForm } from '@/components/ConfirmActionForm';
import { FestivalOfferForm } from '@/components/FestivalOfferForm';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const NOW_ISO = new Date().toISOString();

const DEFAULT_FALLBACK_OFFER: FestivalOfferRow = {
  id: 1,
  festival_name: 'New Year Sale',
  headline: 'New Year Freshness Sale',
  subheadline:
    'Build your own Alumist combo — pick your favourite variants at special New Year prices.',
  badge_text: 'Limited Time · New Year Offer',
  theme_key: 'new-year',
  is_active: true,
  show_popup: true,
  show_header_link: true,
  ends_at: null,
  updated_at: NOW_ISO,
};

const DEFAULT_FALLBACK_COMBOS: ComboOfferRow[] = [
  {
    id: '55555555-5555-4555-8555-555555555501',
    slug: 'new-year-complete-combo',
    title: 'Complete Freshness Combo',
    subtitle: 'Any 1 Roll-On + Any 1 Single Deo Bar (Natural or Aloe Vera) + 1 Alum Spray Deo',
    badge_text: 'Best Value',
    combo_price_paise: 59900,
    slots: [
      { id: 'roll-on-1', label: 'Choose Your Roll-On (60g)', category: 'roll-on', packQuantity: 1 },
      { id: 'body-bar-1', label: 'Choose Your Alum Deo Bar (100g)', category: 'body-bar', packQuantity: 1 },
      { id: 'spray-deo-1', label: 'Choose Your Spray Deo (100ml)', category: 'spray-deo', packQuantity: 1 },
    ],
    sort_order: 1,
    is_active: true,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: '55555555-5555-4555-8555-555555555502',
    slug: 'new-year-trio-roll-on-combo',
    title: 'Pick Any 3 Roll-Ons',
    subtitle: 'Mix & match any 3 Crystal Roll-On Sticks of your choice',
    badge_text: 'Most Popular',
    combo_price_paise: 39900,
    slots: [
      { id: 'roll-on-1', label: '1st Roll-On (60g)', category: 'roll-on', packQuantity: 1 },
      { id: 'roll-on-2', label: '2nd Roll-On (60g)', category: 'roll-on', packQuantity: 1 },
      { id: 'roll-on-3', label: '3rd Roll-On (60g)', category: 'roll-on', packQuantity: 1 },
    ],
    sort_order: 2,
    is_active: true,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
];

export default async function AdminOffersPage() {
  const admin = await requireAdminPage();
  const supabase = createAdminServiceClient();

  const [{ data: offerRow, error: offerErr }, { data: comboRows, error: comboErr }] =
    await Promise.all([
      supabase.from('festival_offers').select('*').eq('id', 1).maybeSingle(),
      supabase.from('combo_offers').select('*').order('sort_order', { ascending: true }),
    ]);

  const migrationMissing = Boolean(offerErr || comboErr);
  const offer = (offerRow as FestivalOfferRow | null) ?? DEFAULT_FALLBACK_OFFER;
  const combos = migrationMissing
    ? DEFAULT_FALLBACK_COMBOS
    : ((comboRows ?? []) as ComboOfferRow[]);
  const storefrontBase = (process.env.STOREFRONT_PUBLIC_URL ?? '').trim().replace(/\/$/, '');
  const liveOffersUrl = storefrontBase ? `${storefrontBase}/offers` : null;

  return (
    <AdminShell adminEmail={admin.email}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-espresso">Festival Offers &amp; Combos</h1>
          <p className="mt-1 text-sm text-espresso/70">
            Change combo prices right below, rename the sale for the next festival, or turn the
            pop-up on/off anytime. Saved changes appear on the website within ~15 seconds.
          </p>
        </div>
        {liveOffersUrl && (
          <a
            href={liveOffersUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-espresso bg-white px-4 py-2 text-xs font-semibold text-espresso hover:bg-espresso hover:text-cream"
          >
            View Live Offers Page
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {migrationMissing && (
        <div className="mt-5 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-sm text-amber-950">
          <p className="font-semibold">One-time database setup needed to save edits</p>
          <p className="mt-1 text-xs leading-relaxed">
            Your storefront is showing the two default New Year combos below (preview only). Run{' '}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
              supabase/migrations/20261230000002_festival_offers_and_combos.sql
            </code>{' '}
            in your <strong>Supabase SQL Editor</strong> once to unlock saving price, combo, and
            festival changes.
          </p>
        </div>
      )}

      {/* Quick Current Status Bar — 1-click ON/OFF controls */}
      <section className="mt-6 rounded-2xl border-2 border-espresso/15 bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso/55">
              Current Offer Status
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="text-lg font-semibold text-espresso">{offer.festival_name}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  offer.is_active
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-zinc-200 text-zinc-700'
                }`}
              >
                {offer.is_active ? 'LIVE' : 'OFF (Hidden)'}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  offer.show_popup
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-zinc-100 text-zinc-600'
                }`}
              >
                Pop-up: {offer.show_popup ? 'ON' : 'OFF'}
              </span>
              {offer.ends_at && (
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-900">
                  Countdown ends:{' '}
                  {new Date(offer.ends_at).toLocaleString('en-IN', {
                    timeZone: 'Asia/Kolkata',
                    day: 'numeric',
                    month: 'short',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}{' '}
                  IST
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="#festival-banner"
              className="inline-flex min-h-[42px] items-center rounded-full border border-border-warm bg-white px-4 py-2 text-xs font-semibold text-espresso hover:border-espresso"
            >
              Festival Name &amp; Colours ↓
            </a>

            <ConfirmActionForm
              action={toggleFestivalPopupAction}
              confirmTitle={offer.show_popup ? 'Turn Off Offer Pop-up?' : 'Turn On Offer Pop-up?'}
              confirmDescription={
                offer.show_popup
                  ? 'Visitors will stop seeing the offer pop-up when opening the website (the /offers page stays unchanged).'
                  : 'Visitors will immediately see the festival offer pop-up when opening the website.'
              }
              confirmButtonLabel={offer.show_popup ? 'Confirm Turn Off' : 'Confirm Turn On'}
              destructive={offer.show_popup}
            >
              <input type="hidden" name="nextShow" value={String(!offer.show_popup)} />
              <button
                type="submit"
                disabled={migrationMissing}
                className="min-h-[42px] rounded-full border border-border-warm bg-white px-4 py-2 text-xs font-semibold text-espresso hover:border-espresso disabled:opacity-50"
              >
                {offer.show_popup ? 'Hide Pop-up' : 'Show Pop-up'}
              </button>
            </ConfirmActionForm>

            <ConfirmActionForm
              action={toggleFestivalOfferLiveAction}
              confirmTitle={
                offer.is_active ? 'Turn Off the Entire Offer?' : 'Turn On the Entire Offer?'
              }
              confirmDescription={
                offer.is_active
                  ? 'This hides the Offers page, pop-up, and menu button from visitors until you turn it back on.'
                  : 'This makes the current festival offer live on the website immediately.'
              }
              confirmButtonLabel={offer.is_active ? 'Confirm Turn Off' : 'Confirm Turn On'}
              destructive={offer.is_active}
            >
              <input type="hidden" name="nextActive" value={String(!offer.is_active)} />
              <button
                type="submit"
                disabled={migrationMissing}
                className={`min-h-[42px] rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50 ${
                  offer.is_active
                    ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                    : 'bg-espresso text-cream hover:bg-terracotta'
                }`}
              >
                {offer.is_active ? 'Turn Offer OFF' : 'Turn Offer ON'}
              </button>
            </ConfirmActionForm>
          </div>
        </div>
      </section>

      {/* Step 1 (RIGHT AT THE TOP!): Change Combo Prices & Items */}
      <section id="combo-prices" className="mt-8 scroll-mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-espresso/60">
              Step 1 · Current Offer Combos &amp; Prices ({combos.length})
            </h2>
            <p className="mt-0.5 text-xs text-espresso/65">
              Type a new price in the <strong>Price (₹)</strong> box and click{' '}
              <strong>Save ₹</strong> — or click <strong>Edit Combo Name, Items &amp; Badge</strong>{' '}
              to change what is included.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {combos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-warm bg-surface p-6 text-center text-sm text-espresso/65">
              No combos added yet. Click <strong>+ Add New Combo Offer</strong> below to create one.
            </div>
          ) : (
            combos.map((combo) => (
              <div
                key={combo.id}
                className="rounded-2xl border-2 border-espresso/15 bg-surface p-4 sm:p-5"
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-espresso">{combo.title}</h3>
                      <span className="rounded-full bg-espresso px-2.5 py-0.5 text-xs font-semibold text-cream">
                        Currently {formatInr(Number(combo.combo_price_paise))}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          combo.is_active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-zinc-200 text-zinc-700'
                        }`}
                      >
                        {combo.is_active ? 'Live' : 'Hidden'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-espresso/70">{describeComboSlots(combo.slots)}</p>
                    {combo.subtitle && (
                      <p className="mt-0.5 text-xs text-espresso/60">{combo.subtitle}</p>
                    )}
                  </div>

                  {/* Quick Price Update right on the card (always visible above the fold!) */}
                  <ConfirmActionForm
                    action={updateComboPriceQuickAction}
                    confirmTitle={`Update price for "${combo.title}"?`}
                    confirmDescription="Customers will see the new combo price immediately (within ~15 seconds)."
                    confirmButtonLabel="Confirm New Price"
                    className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-espresso/20 bg-white px-3.5 py-2.5"
                  >
                    <input type="hidden" name="comboId" value={combo.id} />
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-espresso">
                      <span>Change Price (₹)</span>
                      <input
                        type="number"
                        name="comboPriceRupees"
                        inputMode="numeric"
                        min={1}
                        required
                        disabled={migrationMissing}
                        defaultValue={Math.round(Number(combo.combo_price_paise) / 100)}
                        className="min-h-[40px] w-24 rounded-lg border border-border-warm bg-cream/30 px-2.5 text-base font-bold disabled:opacity-60 sm:text-sm"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={migrationMissing}
                      className="min-h-[40px] rounded-full bg-espresso px-4 py-1.5 text-xs font-semibold text-cream hover:bg-terracotta disabled:opacity-50"
                    >
                      Save ₹
                    </button>
                  </ConfirmActionForm>
                </div>

                {/* Clear Action Buttons */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <ConfirmActionForm
                    action={duplicateComboOfferAction}
                    confirmTitle={`Copy "${combo.title}"?`}
                    confirmDescription="Creates a hidden copy so you can tweak the price or items before making it live."
                    confirmButtonLabel="Confirm Duplicate"
                  >
                    <input type="hidden" name="comboId" value={combo.id} />
                    <button
                      type="submit"
                      disabled={migrationMissing}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border-warm bg-white px-4 py-1.5 text-xs font-semibold text-espresso hover:border-espresso disabled:opacity-50"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicate
                    </button>
                  </ConfirmActionForm>

                  <ConfirmActionForm
                    action={toggleComboOfferActiveAction}
                    confirmTitle={`${combo.is_active ? 'Hide' : 'Show'} "${combo.title}"?`}
                    confirmDescription={
                      combo.is_active
                        ? 'Customers will no longer see this combo on the Offers page.'
                        : 'This combo will appear immediately on the Offers page.'
                    }
                    confirmButtonLabel={combo.is_active ? 'Confirm Hide' : 'Confirm Show'}
                    destructive={combo.is_active}
                  >
                    <input type="hidden" name="comboId" value={combo.id} />
                    <input type="hidden" name="nextActive" value={String(!combo.is_active)} />
                    <button
                      type="submit"
                      disabled={migrationMissing}
                      className="min-h-[40px] rounded-full border border-border-warm bg-white px-4 py-1.5 text-xs font-semibold hover:border-espresso disabled:opacity-50"
                    >
                      {combo.is_active ? 'Hide' : 'Show'}
                    </button>
                  </ConfirmActionForm>

                  <ConfirmActionForm
                    action={deleteComboOfferAction}
                    confirmTitle={`Delete "${combo.title}"?`}
                    confirmDescription="This permanently removes the combo offer. Past orders are NOT affected."
                    confirmButtonLabel="Confirm Delete"
                    destructive
                  >
                    <input type="hidden" name="comboId" value={combo.id} />
                    <button
                      type="submit"
                      disabled={migrationMissing}
                      className="min-h-[40px] rounded-full border border-red-200 bg-white px-4 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </ConfirmActionForm>
                </div>

                {/* Prominent full Edit Combo drawer */}
                {!migrationMissing && (
                  <details className="mt-4 overflow-hidden rounded-xl border border-espresso/20 bg-white">
                    <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 bg-cream/50 px-4 py-2 text-xs font-semibold text-espresso hover:bg-cream">
                      <Pencil className="h-3.5 w-3.5" />
                      Edit Combo Name, Price, Badge &amp; Included Items
                    </summary>
                    <div className="border-t border-border-warm p-4">
                      <ComboEditorForm
                        key={combo.updated_at}
                        combo={combo}
                        submitLabel="Save Combo Changes"
                      />
                    </div>
                  </details>
                )}
              </div>
            ))
          )}
        </div>

        {!migrationMissing && (
          <details className="mt-4 rounded-2xl border-2 border-dashed border-espresso/25 bg-surface p-4 sm:p-5">
            <summary className="min-h-[40px] cursor-pointer list-none text-sm font-semibold text-espresso">
              + Add New Combo Offer
            </summary>
            <div className="mt-4 border-t border-border-warm pt-4">
              <ComboEditorForm submitLabel="Add Combo Offer" />
            </div>
          </details>
        )}
      </section>

      {/* Step 2: Edit Current Festival Banner & Pop-up */}
      <section id="festival-banner" className="mt-10 scroll-mt-6">
        <h2 className="text-sm font-semibold uppercase tracking-[0.1em] text-espresso/60">
          Step 2 · Edit Festival Name, Message &amp; Colour
        </h2>
        <div className="mt-3">
          <FestivalOfferForm key={offer.updated_at} offer={offer} />
        </div>
      </section>
    </AdminShell>
  );
}
