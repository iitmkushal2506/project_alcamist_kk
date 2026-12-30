import { type StoreSettingsRow } from '@alcamist/shared';
import { updateStoreSettingsAction } from '@/app/actions';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmActionForm } from '@/components/ConfirmActionForm';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const admin = await requireAdminPage();
  const supabase = createAdminServiceClient();
  const { data } = await supabase.from('store_settings').select('*').eq('id', 1).single();
  const settings = data as StoreSettingsRow;

  return (
    <AdminShell adminEmail={admin.email}>
      <h1 className="text-2xl font-semibold text-espresso">Shipping, Tax &amp; Seller Settings</h1>
      <p className="mt-1 text-sm text-espresso/70">
        Changes here apply immediately to server-side checkout pricing and storefront policy pages.
      </p>

      <ConfirmActionForm
        action={updateStoreSettingsAction}
        confirmTitle="Save Store Settings"
        confirmDescription="These settings immediately affect server-side checkout pricing, footer info, and policy pages."
        confirmButtonLabel="Confirm & Save Changes"
        className="mt-6 space-y-6 rounded-2xl border border-border-warm bg-surface p-4 sm:p-6"
      >
        <fieldset className="rounded-xl border-2 border-espresso/20 bg-cream/60 p-4">
          <legend className="px-2 text-xs font-semibold uppercase tracking-[0.14em] text-espresso">
            Checkout Mode (Read Live on Every Checkout Request)
          </legend>
          <p className="mt-1 text-xs text-espresso/75">
            Switch anytime without changing code. Existing pre-bookings keep working normally even
            after switching to Paid checkout.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="flex min-h-[48px] cursor-pointer items-start gap-2.5 rounded-xl border border-border-warm bg-white p-3 text-sm">
              <input
                type="radio"
                name="checkoutMode"
                value="prebooking"
                defaultChecked={(settings.checkout_mode ?? 'prebooking') !== 'paid'}
                className="mt-1 h-4 w-4 shrink-0"
              />
              <span>
                <strong className="block text-espresso">Pre-booking (no payment)</strong>
                <span className="text-xs text-espresso/70">
                  Customers reserve items without paying. You confirm and follow up manually.
                </span>
              </span>
            </label>
            <label className="flex min-h-[48px] cursor-pointer items-start gap-2.5 rounded-xl border border-border-warm bg-white p-3 text-sm">
              <input
                type="radio"
                name="checkoutMode"
                value="paid"
                defaultChecked={settings.checkout_mode === 'paid'}
                className="mt-1 h-4 w-4 shrink-0"
              />
              <span>
                <strong className="block text-espresso">Paid checkout</strong>
                <span className="text-xs text-espresso/70">
                  Collect online payment via the configured payment gateway before confirming orders.
                </span>
              </span>
            </label>
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm">
            <span className="font-medium">Free shipping threshold (₹)</span>
            <input
              type="number"
              inputMode="numeric"
              name="freeShippingThresholdRupees"
              min={0}
              defaultValue={Math.round(Number(settings.free_shipping_threshold_paise) / 100)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm px-3 py-2 text-base"
            />
          </label>
          <label className="text-sm">
            <span className="font-medium">Flat shipping fee below threshold (₹)</span>
            <input
              type="number"
              inputMode="numeric"
              name="flatShippingFeeRupees"
              min={0}
              defaultValue={Math.round(Number(settings.flat_shipping_fee_paise) / 100)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm px-3 py-2 text-base"
            />
          </label>
        </div>

        <fieldset className="rounded-xl border border-border-warm bg-cream/60 p-4">
          <legend className="px-2 text-xs font-semibold uppercase tracking-[0.14em] text-espresso/70">
            Tax Settings (Currently Switched Off)
          </legend>
          <div className="mt-2 grid gap-4 sm:grid-cols-3">
            <label className="flex min-h-[44px] items-center gap-2 text-sm">
              <input type="checkbox" name="taxEnabled" defaultChecked={settings.tax_enabled} className="h-4 w-4" />
              Enable tax calculation
            </label>
            <label className="text-xs">
              <span>Label (keep empty when off)</span>
              <input
                type="text"
                name="taxLabel"
                defaultValue={settings.tax_label ?? ''}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-border-warm bg-white px-2.5 py-2 text-base"
              />
            </label>
            <label className="text-xs">
              <span>Rate (%)</span>
              <input
                type="number"
                inputMode="decimal"
                name="taxRatePercent"
                min={0}
                max={50}
                step="0.5"
                defaultValue={settings.tax_rate_bps / 100}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-border-warm bg-white px-2.5 py-2 text-base"
              />
            </label>
          </div>
          <label className="mt-3 flex min-h-[44px] items-center gap-2 text-xs text-espresso/75">
            <input type="checkbox" name="taxInclusive" defaultChecked={settings.tax_inclusive} className="h-4 w-4" />
            Prices are tax-inclusive when enabled
          </label>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm">
            <span className="font-medium">Seller legal name</span>
            <input
              type="text"
              name="sellerLegalName"
              defaultValue={settings.seller_legal_name}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm px-3 py-2 text-base"
            />
          </label>
          <label className="text-sm">
            <span className="font-medium">Support email (single public contact)</span>
            <input
              type="email"
              inputMode="email"
              name="supportEmail"
              required
              defaultValue={settings.support_email ?? 'contactalumist@gmail.com'}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm px-3 py-2 text-base"
            />
          </label>
          <label className="text-sm">
            <span className="font-medium">Support phone</span>
            <input
              type="tel"
              inputMode="tel"
              name="supportPhone"
              defaultValue={settings.support_phone}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm px-3 py-2 text-base"
            />
          </label>
          <label className="text-sm sm:col-span-2">
            <span className="font-medium">Registered address</span>
            <input
              type="text"
              name="sellerAddress"
              defaultValue={settings.seller_address}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm px-3 py-2 text-base"
            />
          </label>
          <label className="text-sm">
            <span className="font-medium">Grievance Officer name</span>
            <input
              type="text"
              name="grievanceOfficerName"
              defaultValue={settings.grievance_officer_name}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm px-3 py-2 text-base"
            />
          </label>
          <label className="text-sm">
            <span className="font-medium">Grievance Officer contact</span>
            <input
              type="text"
              name="grievanceOfficerContact"
              defaultValue={settings.grievance_officer_contact}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-border-warm px-3 py-2 text-base"
            />
          </label>
        </div>

        <button
          type="submit"
          className="min-h-[48px] w-full rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-cream hover:bg-terracotta sm:w-auto"
        >
          Save Changes
        </button>
      </ConfirmActionForm>
    </AdminShell>
  );
}
