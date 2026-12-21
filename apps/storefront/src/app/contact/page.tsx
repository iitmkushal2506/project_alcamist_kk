import type { Metadata } from 'next';
import { getStoreSettings } from '@/lib/catalog';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Contact & Grievance Details (Draft)',
  description: 'Customer support and Grievance Officer placeholder details for Alcamist.',
};

export default async function ContactPage() {
  const settings = await getStoreSettings();
  return (
    <PolicyPageShell title="Contact & Grievance Details">
      <section className="rounded-2xl border-2 border-[#0B0B0F] bg-white p-6">
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">Customer Support</h2>
        <p className="mt-2">
          <strong>Phone / Support:</strong> {settings.support_phone}
          <br />
          <strong>Hours:</strong> [PLACEHOLDER: e.g. Mon–Sat, 10:00 AM – 6:00 PM IST]
        </p>
      </section>

      <section className="rounded-2xl border-2 border-[#0B0B0F] bg-white p-6">
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          Grievance Officer (India E-Commerce Rules)
        </h2>
        <p className="mt-2">
          <strong>Name:</strong> {settings.grievance_officer_name}
          <br />
          <strong>Contact:</strong> {settings.grievance_officer_contact}
          <br />
          <strong>Seller Entity:</strong> {settings.seller_legal_name}
          <br />
          <strong>Address:</strong> {settings.seller_address}
        </p>
        <p className="mt-3 text-xs text-[#0B0B0F]/65">
          [PLACEHOLDER — LEGAL REVIEW REQUIRED] Add statutory acknowledgement &amp; resolution SLAs
          once confirmed with legal counsel.
        </p>
      </section>
    </PolicyPageShell>
  );
}
