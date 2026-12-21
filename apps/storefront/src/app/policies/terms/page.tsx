import type { Metadata } from 'next';
import { getStoreSettings } from '@/lib/catalog';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Terms of Service (Draft)',
  description: 'Draft terms of service for Alcamist prepaid orders in India.',
};

export default async function TermsPolicyPage() {
  const settings = await getStoreSettings();
  return (
    <PolicyPageShell title="Terms of Service">
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">1. Seller Information</h2>
        <p className="mt-2">
          <strong>Entity:</strong> {settings.seller_legal_name}
          <br />
          <strong>Registered Address:</strong> {settings.seller_address}
          <br />
          <strong>Country of Origin:</strong> {settings.country_of_origin_default}
        </p>
      </section>
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">2. Pricing &amp; Orders</h2>
        <p className="mt-2">
          All prices are shown in Indian Rupees (INR). We accept prepaid orders only via Razorpay
          and do not offer Cash on Delivery (COD). Final payable totals are verified server-side at
          checkout.
        </p>
      </section>
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">3. Product Information</h2>
        <p className="mt-2">
          [PLACEHOLDER — LEGAL REVIEW REQUIRED] Product descriptions and draft claims marked
          &ldquo;Needs verification&rdquo; are pending final review. Confirm governing law,
          jurisdiction, and limitation of liability clauses with counsel before launch.
        </p>
      </section>
    </PolicyPageShell>
  );
}
