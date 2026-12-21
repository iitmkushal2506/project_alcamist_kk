import type { Metadata } from 'next';
import { formatInr } from '@alcamist/shared';
import { getStoreSettings } from '@/lib/catalog';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Shipping Policy (Draft)',
  description: 'Draft shipping charges, dispatch, and tracking details for Alcamist orders.',
};

export default async function ShippingPolicyPage() {
  const settings = await getStoreSettings();
  return (
    <PolicyPageShell title="Shipping Policy">
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">1. Shipping Fees</h2>
        <p className="mt-2">
          Shipping is <strong>free</strong> on prepaid orders above{' '}
          {formatInr(settings.free_shipping_threshold_paise)}. Orders below that threshold carry a
          flat shipping fee of {formatInr(settings.flat_shipping_fee_paise)}.
        </p>
      </section>
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">2. Dispatch &amp; Delivery</h2>
        <p className="mt-2">
          [PLACEHOLDER — LEGAL REVIEW REQUIRED] Confirm warehouse dispatch timeline (e.g., 1–2
          business days), serviceable Indian PIN codes, and courier delivery estimates before going
          live.
        </p>
      </section>
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">3. Order Tracking</h2>
        <p className="mt-2">
          Once your order is confirmed, save your tracking link from the order confirmation page or
          visit <code>/track-order</code> with your order number and mobile number.
        </p>
      </section>
    </PolicyPageShell>
  );
}
