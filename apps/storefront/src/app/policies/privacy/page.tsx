import type { Metadata } from 'next';
import { getStoreSettings } from '@/lib/catalog';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Privacy Policy (Draft)',
  description: 'Draft privacy policy covering guest phone checkout and Indian data protection obligations.',
};

export default async function PrivacyPolicyPage() {
  const settings = await getStoreSettings();
  return (
    <PolicyPageShell title="Privacy Policy">
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">1. Data We Collect</h2>
        <p className="mt-2">
          Alcamist currently supports guest checkout only. When you place an order, we collect your
          full name, 10-digit Indian mobile number, and shipping address (including PIN code). We do
          not collect email addresses or create mandatory customer accounts at this stage.
        </p>
      </section>
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">2. Payments</h2>
        <p className="mt-2">
          Payments are processed via Razorpay (prepaid only). Card, UPI, or bank credentials are
          handled directly by Razorpay and are not stored on our servers.
        </p>
      </section>
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">
          3. Data Protection Rights (India — DPDP Act Draft Notice)
        </h2>
        <p className="mt-2">
          [PLACEHOLDER — LEGAL REVIEW REQUIRED] Under applicable Indian data protection law, you may
          request access, correction, or deletion of personal data retained for order fulfillment by
          contacting our Grievance Officer below. Certain transaction records may be retained as
          required by applicable law.
        </p>
      </section>
      <section>
        <h2 className="font-display text-2xl font-extrabold text-[#0B0B0F]">4. Grievance Contact</h2>
        <p className="mt-2">
          {settings.grievance_officer_name} · {settings.grievance_officer_contact}
        </p>
      </section>
    </PolicyPageShell>
  );
}
