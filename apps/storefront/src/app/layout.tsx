import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google';
import { BRAND_NAME, BRAND_TAGLINE } from '@alcamist/shared/constants';
import { getActiveFestivalOffer, getAnnouncementPromotions, getStoreSettings } from '@/lib/catalog';
import { getLiveCheckoutMode } from '@/lib/checkout-mode';
import { AnnouncementBar } from '@/components/AnnouncementBar';
import { BackToTopButton } from '@/components/BackToTopButton';
import { CartDrawerLoader } from '@/components/CartDrawerLoader';
import { FestivalOfferPopup } from '@/components/FestivalOfferPopup';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import './globals.css';

const displayHead = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['700', '800'],
  variable: '--font-display-head',
  display: 'swap',
  adjustFontFallback: true,
});

const sansBody = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-display-body',
  display: 'swap',
  adjustFontFallback: true,
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://alcamist.in';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FFFFFF',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${BRAND_NAME} — Everyday Alum Personal Care`,
    template: `%s | ${BRAND_NAME}`,
  },
  description: BRAND_TAGLINE,
  openGraph: {
    title: `${BRAND_NAME} — Everyday Alum Personal Care`,
    description: BRAND_TAGLINE,
    type: 'website',
    locale: 'en_IN',
    siteName: BRAND_NAME,
    images: [
      {
        url: '/images/alumist-lineup-poster.webp',
        width: 900,
        height: 1200,
        alt: 'Alumist 5-variant Crystal Roll-On Stick lineup',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${BRAND_NAME} — Everyday Alum Personal Care`,
    description: BRAND_TAGLINE,
    images: ['/images/alumist-lineup-poster.webp'],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [settings, announcements, festivalOffer, checkoutMode] = await Promise.all([
    getStoreSettings(),
    getAnnouncementPromotions(),
    getActiveFestivalOffer(),
    getLiveCheckoutMode(),
  ]);

  const showOffersLink = Boolean(
    festivalOffer?.offer.is_active && festivalOffer.offer.show_header_link,
  );
  const offersLinkLabel = festivalOffer?.offer.festival_name?.trim() || 'Offers';

  return (
    <html lang="en" className={`${displayHead.variable} ${sansBody.variable} scroll-smooth`}>
      <body className="flex min-h-screen flex-col bg-white font-sans text-[#0B0B0F] antialiased">
        <AnnouncementBar
          promotions={announcements}
          liveFestivalOffer={festivalOffer?.offer ?? null}
        />
        <SiteHeader showOffersLink={showOffersLink} offersLinkLabel={offersLinkLabel} />
        <main className="flex-1">{children}</main>
        <SiteFooter settings={settings} checkoutMode={checkoutMode} />
        <BackToTopButton />
        {festivalOffer && (
          <FestivalOfferPopup offer={festivalOffer.offer} combos={festivalOffer.combos} />
        )}
        <CartDrawerLoader
          freeShippingThresholdPaise={settings.free_shipping_threshold_paise}
          flatShippingFeePaise={settings.flat_shipping_fee_paise}
          checkoutMode={checkoutMode}
        />
      </body>
    </html>
  );
}
