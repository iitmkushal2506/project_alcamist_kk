import type { Metadata } from 'next';
import { getStoreSettings } from '@/lib/catalog';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Refund & Return Policy (Draft)',
  description: 'Draft refund and return policy for Alcamist personal care orders.',
};

export default async function RefundsPolicyPage() {
  const settings = await getStoreSettings();
  return (
    <PolicyPageShell title="Refund & Return Policy">
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">1. Damaged or Wrong Items</h2>
        <p className="mt-2">
          [PLACEHOLDER — LEGAL REVIEW REQUIRED] Because these are personal care items, opened or
          used products are generally non-returnable unless damaged in transit, defective, or
          incorrectly fulfilled. Specify your exact claim window (e.g., 48 hours from delivery) and
          proof requirements before launch.
        </p>
      </section>
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">2. Refunds</h2>
        <p className="mt-2">
          If an item runs out of stock after payment capture or a refund is approved, refunds are
          initiated to the original prepaid payment method via Razorpay. Final bank settlement times
          vary by issuer (typically 5–7 business days — verify exact SLA before launch).
        </p>
      </section>
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">3. Support Contact</h2>
        <p className="mt-2">{settings.support_phone}</p>
      </section>
    </PolicyPageShell>
  );
}
