import {
  getActiveFestivalOffer,
  getActiveProducts,
  getActiveSocialVideos,
  getApprovedReviews,
  getPublishedArticles,
  getStoreSettings,
} from '@/lib/catalog';
import { getLiveCheckoutMode } from '@/lib/checkout-mode';
import { BoldHero } from '@/components/BoldHero';
import { ProductCard } from '@/components/ProductCard';
import { TrustEditorialSections } from '@/components/HomeSections';

export const revalidate = 300;

export default async function HomePage() {
  const [settings, products, reviews, articles, socialVideos, checkoutMode, festivalOffer] =
    await Promise.all([
      getStoreSettings(),
      getActiveProducts(),
      getApprovedReviews(),
      getPublishedArticles(),
      getActiveSocialVideos(),
      getLiveCheckoutMode(),
      getActiveFestivalOffer(),
    ]);

  const rollOn = products.find((p) => p.category === 'roll-on') ?? products[0];

  return (
    <>
      <BoldHero
        rollOnProduct={rollOn}
        freeShippingThresholdPaise={settings.free_shipping_threshold_paise}
        liveFestivalOffer={festivalOffer?.offer ?? null}
      />

      {/* Big Colour-Blocked Product Cards */}
      <section id="shop" className="overflow-x-clip bg-white py-14 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex rounded-full bg-[#B6F000] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B0B0F]">
                The Lineup
              </p>
              <h2 className="mt-3 font-display text-4xl font-extrabold tracking-[-0.03em] text-[#0B0B0F] sm:text-6xl">
                Pick your colour.
              </h2>
            </div>
            <p className="max-w-xs text-xs font-medium leading-relaxed text-[#0B0B0F]/65">
              Solid and liquid potassium alum (phitkari) essentials: roll-on sticks, body deo bars,
              and touch-free spray deodorants.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        </div>
      </section>

      <TrustEditorialSections
        reviews={reviews}
        articles={articles}
        socialVideos={socialVideos}
        freeShippingThresholdPaise={settings.free_shipping_threshold_paise}
        flatShippingFeePaise={settings.flat_shipping_fee_paise}
        checkoutMode={checkoutMode}
      />
    </>
  );
}
