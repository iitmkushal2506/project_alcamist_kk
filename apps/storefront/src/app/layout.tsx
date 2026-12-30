import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google';
import { BRAND_NAME } from '@alcamist/shared/constants';
import { getActiveFestivalOffer, getAnnouncementPromotions, getStoreSettings } from '@/lib/catalog';
import { getLiveCheckoutMode } from '@/lib/checkout-mode';
import { getSiteUrl } from '@/lib/site-url';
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

const siteUrl = getSiteUrl();
const DEFAULT_TITLE = `${BRAND_NAME} — Everyday Potassium Alum Personal Care`;
const DEFAULT_DESCRIPTION =
  'Shop solid potassium alum (phitkari) roll-on sticks, body deo bars, and spray deo at Alumist. Honest ingredients, clear care guides, and easy guest checkout.';
const DEFAULT_OG_IMAGE = `${siteUrl}/images/og/og-home.jpg`;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#00875A',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: DEFAULT_TITLE,
    template: `%s | ${BRAND_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: BRAND_NAME,
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/icon.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    url: `${siteUrl}/`,
    type: 'website',
    locale: 'en_IN',
    siteName: BRAND_NAME,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'Alumist everyday potassium alum roll-on sticks, body deo bars, and spray deo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        alt: 'Alumist everyday potassium alum roll-on sticks, body deo bars, and spray deo',
      },
    ],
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
    <html lang="en-IN" className={`${displayHead.variable} ${sansBody.variable} scroll-smooth`}>
      <body className="flex min-h-screen flex-col bg-white font-sans text-[#0B0B0F] antialiased">
        <AnnouncementBar
          promotions={announcements}
          liveFestivalOffer={festivalOffer?.offer ?? null}
          checkoutMode={checkoutMode}
        />
        <SiteHeader showOffersLink={showOffersLink} offersLinkLabel={offersLinkLabel} />
        <main className="flex-1">{children}</main>
        <SiteFooter settings={settings} checkoutMode={checkoutMode} />
        <BackToTopButton />
        {festivalOffer && (
          <FestivalOfferPopup
            offer={festivalOffer.offer}
            combos={festivalOffer.combos}
            checkoutMode={checkoutMode}
          />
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
