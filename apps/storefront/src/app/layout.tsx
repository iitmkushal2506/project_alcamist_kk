import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google';
import { BRAND_NAME, BRAND_TAGLINE } from '@alcamist/shared';
import { getAnnouncementPromotions, getStoreSettings } from '@/lib/catalog';
import { AnnouncementBar } from '@/components/AnnouncementBar';
import { CartDrawer } from '@/components/CartDrawer';
import { MotionShell } from '@/components/MotionShell';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import './globals.css';

const displayHead = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-display-head',
  display: 'swap',
});

const sansBody = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-display-body',
  display: 'swap',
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
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [settings, announcements] = await Promise.all([
    getStoreSettings(),
    getAnnouncementPromotions(),
  ]);

  return (
    <html lang="en" className={`${displayHead.variable} ${sansBody.variable} scroll-smooth`}>
      <body className="flex min-h-screen flex-col bg-white font-sans text-[#0B0B0F] antialiased">
        <MotionShell>
          <AnnouncementBar promotions={announcements} />
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter settings={settings} />
          <CartDrawer
            freeShippingThresholdPaise={settings.free_shipping_threshold_paise}
            flatShippingFeePaise={settings.flat_shipping_fee_paise}
          />
        </MotionShell>
      </body>
    </html>
  );
}
