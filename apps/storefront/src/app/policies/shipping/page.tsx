import type { Metadata } from 'next';
import Link from 'next/link';
import { formatInr } from '@alcamist/shared';
import { getLiveCheckoutMode } from '@/lib/checkout-mode';
import { getStoreSettings } from '@/lib/catalog';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Delivery & Shipping Policy',
  description: 'Delivery fees, serviceable PIN codes, order handling, and live tracking for Alumist orders and pre-bookings.',
};

export default async function ShippingPolicyPage() {
  const [settings, checkoutMode] = await Promise.all([
    getStoreSettings(),
    getLiveCheckoutMode(),
  ]);
  const isPrebooking = checkoutMode === 'prebooking';
  return (
    <PolicyPageShell title="Delivery & Shipping Policy" lastUpdated="December 2026">
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          1. Delivery Charges &amp; Payment Mode
        </h2>
        <p className="mt-2">
          {isPrebooking ? (
            <>
              We are currently accepting <strong>pre-bookings with no payment taken online</strong>.
              A pre-booking is not a confirmed sale until our team contacts you by phone call or
              WhatsApp on your mobile number to confirm the order.{' '}
            </>
          ) : (
            <>
              We accept <strong>prepaid orders only</strong> (UPI, cards, and netbanking via secure
              online payment). Cash on Delivery (COD) is not available.{' '}
            </>
          )}
          Delivery is currently available across{' '}
          <strong>
            Delhi, Gurgaon, Faridabad, Noida, Greater Noida, Ghaziabad, and Chandigarh
          </strong>{' '}
          (verified by serviceable 6-digit PIN codes in the bag drawer and at checkout).
        </p>
        <ul className="mt-2 list-disc space-y-1.5 pl-6">
          <li>
            <strong>Orders above {formatInr(settings.free_shipping_threshold_paise)}:</strong> Free
            delivery.
          </li>
          <li>
            <strong>Orders at or below {formatInr(settings.free_shipping_threshold_paise)}:</strong>{' '}
            Flat delivery fee of {formatInr(settings.flat_shipping_fee_paise)}.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          2. Order Confirmation &amp; Packing
        </h2>
        <p className="mt-2">
          {isPrebooking
            ? 'After you submit a pre-booking, we contact you by phone call or WhatsApp to confirm the order before packing. Items are cushioned to help reduce chipping or cracking of solid alum sticks and bars during handoff. We update orders through Confirmed, Packed, Out for Delivery, and Delivered stages.'
            : 'Orders are confirmed and packed only after payment is verified on our servers. Items are cushioned to help reduce chipping or cracking of solid alum sticks and bars during handoff. We update orders through Confirmed, Packed, Out for Delivery, and Delivered stages.'}
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          3. Live Order Tracking
        </h2>
        <p className="mt-2">
          {isPrebooking
            ? 'After submitting a pre-booking, save the direct tracking link displayed on your confirmation page (or copy/share it via WhatsApp). '
            : 'After payment succeeds, save the direct tracking link displayed on your order confirmation page (or copy/share it via WhatsApp). '}
          You can check order status, expected delivery time, and assigned delivery contact details
          anytime on our{' '}
          <Link href="/track-order" className="font-semibold underline underline-offset-2 hover:opacity-70">
            Track Order
          </Link>{' '}
          page using your order
          number and the 10-digit mobile number entered at checkout.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          4. Address Accuracy &amp; Failed Deliveries
        </h2>
        <p className="mt-2">
          Please double-check your house/flat number, landmark, locality, state, 6-digit PIN code,
          and reachable mobile number before completing payment. Once an order is marked Out for
          Delivery, address changes may not be possible. Orders that cannot be delivered after
          attempts may be marked Returned.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          5. Damaged Packages on Arrival
        </h2>
        <p className="mt-2">
          If your package arrives visibly crushed, wet, or tampered with, take clear photos before
          discarding the outer carton and contact us with your order number so we can review a
          replacement or refund. Email:{' '}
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
