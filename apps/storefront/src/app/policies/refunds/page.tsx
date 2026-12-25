import type { Metadata } from 'next';
import { getStoreSettings } from '@/lib/catalog';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Refund & Return Policy',
  description: 'Eligibility, timelines, and refund process for ALUMIST prepaid personal care orders.',
};

export default async function RefundsPolicyPage() {
  const settings = await getStoreSettings();
  const hasSupportPhone = settings.support_phone.trim().length > 0;

  return (
    <PolicyPageShell title="Refund & Return Policy" lastUpdated="December 2026">
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          1. Hygiene &amp; Personal Care Returns
        </h2>
        <p className="mt-2">
          Because our products (crystal roll-on sticks, solid body deo bars, and spray deo
          bottles) are personal care items used directly on skin, opened, unsealed, or used
          items cannot be returned for hygiene reasons.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          2. Damaged, Defective, or Wrong Items
        </h2>
        <p className="mt-2">
          If your order arrives physically damaged in transit, broken, leaking, or containing the
          wrong product or variant, contact support with your order number, matching mobile number,
          and clear photos or a short unboxing video of the outer packaging and affected item.
          Requests reported promptly after delivery (ideally within 48 hours of the courier marking
          the parcel delivered) allow us to verify the issue and arrange a replacement or full
          refund.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          3. Out-of-Stock or Cancelled Orders
        </h2>
        <p className="mt-2">
          If an order cannot be fulfilled because an item runs out of stock after payment capture,
          or if you request cancellation before the parcel is handed over to the courier, we will
          cancel the unshipped order and initiate a full refund to your original prepaid payment
          method. Once a shipment has been picked up by the courier, it cannot be cancelled mid-way.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          4. How Refunds Are Processed
        </h2>
        <p className="mt-2">
          All approved refunds are issued back to the original UPI account, debit/credit card, or
          netbanking method via Cashfree Payments. We do not issue cash refunds. After initiation, banks and
          payment networks typically take 5 to 7 business days to reflect the credit in your
          statement.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          5. Return-to-Origin (RTO) Shipments
        </h2>
        <p className="mt-2">
          If a prepaid parcel cannot be delivered due to an incorrect address, unreachable mobile
          number, or repeated failed delivery attempts and is returned to us by the courier, we will
          verify the returned parcel before arranging reshipment or a refund (less actual forward
          shipping charges where applicable).
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">6. Support Contact</h2>
        <p className="mt-2">
          <strong>Email:</strong>{' '}
          <a
            href={`mailto:${settings.support_email}`}
            className="font-semibold underline underline-offset-2 hover:opacity-70"
          >
            {settings.support_email}
          </a>
          {hasSupportPhone && (
            <>
              <br />
              <strong>Phone:</strong> {settings.support_phone}
            </>
          )}
        </p>
      </section>
    </PolicyPageShell>
  );
}
