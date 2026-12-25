import type { Metadata } from 'next';
import { formatInr } from '@alcamist/shared';
import { getStoreSettings } from '@/lib/catalog';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Shipping Policy',
  description: 'Shipping fees, dispatch workflow, delivery estimates, and live order tracking for ALUMIST orders in India.',
};

export default async function ShippingPolicyPage() {
  const settings = await getStoreSettings();
  return (
    <PolicyPageShell title="Shipping Policy" lastUpdated="December 2026">
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          1. Shipping Charges &amp; Payment Mode
        </h2>
        <p className="mt-2">
          We ship <strong>prepaid orders only</strong> (UPI, cards, and netbanking via secure
          online payment processed by Cashfree Payments) across India. Cash on Delivery (COD) is
          not available.
        </p>
        <ul className="mt-2 list-disc space-y-1.5 pl-6">
          <li>
            <strong>Orders above {formatInr(settings.free_shipping_threshold_paise)}:</strong> Free
            shipping.
          </li>
          <li>
            <strong>Orders at or below {formatInr(settings.free_shipping_threshold_paise)}:</strong>{' '}
            Flat shipping fee of {formatInr(settings.flat_shipping_fee_paise)}.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          2. Order Processing &amp; Dispatch
        </h2>
        <p className="mt-2">
          Orders are processed after payment capture is verified on our servers. Parcels are packed
          with protective cushioning to reduce cracking or chipping of solid alum sticks and bars
          during transit. Dispatch timelines vary slightly on weekends, public holidays, or high-volume
          periods, and courier transit times depend on your destination PIN code.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          3. Live Order Tracking
        </h2>
        <p className="mt-2">
          After payment succeeds, save the direct tracking link displayed on your order confirmation
          page. You can also check courier checkpoints (Picked Up, In Transit, Out for Delivery,
          Delivered, or RTO) anytime at <code>/track-order</code> using your order number and the
          10-digit mobile number entered at checkout.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          4. Address Accuracy &amp; Failed Deliveries
        </h2>
        <p className="mt-2">
          Please double-check your house/flat number, landmark, city, state, 6-digit PIN code, and
          reachable mobile number before completing payment. Once a parcel is handed to the courier,
          address changes may not be possible. Parcels that cannot be delivered after courier
          attempts may be returned to origin (RTO).
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          5. Damaged Packages on Arrival
        </h2>
        <p className="mt-2">
          If your parcel arrives visibly crushed, wet, or tampered with, take clear photos before
          discarding the outer carton and contact us via the Contact &amp; Grievance page with your
          order number so we can review a replacement or refund. Email:{' '}
          <a
            href={`mailto:${settings.support_email}`}
            className="font-semibold underline underline-offset-2 hover:opacity-70"
          >
            {settings.support_email}
          </a>.
        </p>
      </section>
    </PolicyPageShell>
  );
}
