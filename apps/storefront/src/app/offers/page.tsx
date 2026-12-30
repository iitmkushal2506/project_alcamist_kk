import Link from 'next/link';
import { getActiveFestivalOffer, getActiveProducts, getStoreSettings } from '@/lib/catalog';
import { getLiveCheckoutMode } from '@/lib/checkout-mode';
import { FestivalOffersClient } from '@/components/FestivalOffersClient';

export const revalidate = 15;

export const metadata = {
  title: 'Festival Combo Offers',
  description: 'Build your own Alumist combo at special festival prices.',
};

export default async function OffersPage() {
  const [offerBundle, products, settings, checkoutMode] = await Promise.all([
    getActiveFestivalOffer(),
    getActiveProducts(),
    getStoreSettings(),
    getLiveCheckoutMode(),
  ]);

  if (!offerBundle) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-4xl font-extrabold text-[#0B0B0F]">
          No active festival offer right now
        </h1>
        <p className="mt-3 text-sm font-medium text-[#0B0B0F]/70">
          Check back soon for our next seasonal combo sale, or browse our everyday alum essentials.
        </p>
        <Link
          href="/#shop"
          className="mt-6 inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#0B0B0F] px-6 py-3 text-xs font-extrabold uppercase tracking-[0.1em] text-white"
        >
          Shop Collection
        </Link>
      </div>
    );
  }

  return (
    <FestivalOffersClient
      offer={offerBundle.offer}
      combos={offerBundle.combos}
      products={products}
      freeShippingThresholdPaise={settings.free_shipping_threshold_paise}
      checkoutMode={checkoutMode}
    />
  );
}
