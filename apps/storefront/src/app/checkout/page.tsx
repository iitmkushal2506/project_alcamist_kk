import type { Metadata } from 'next';
import { getStoreSettings } from '@/lib/catalog';
import { CheckoutClient } from '@/components/CheckoutClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const settings = await getStoreSettings();
  return (
    <CheckoutClient
      freeShippingThresholdPaise={settings.free_shipping_threshold_paise}
      flatShippingFeePaise={settings.flat_shipping_fee_paise}
    />
  );
}
