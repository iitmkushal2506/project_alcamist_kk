import type { Metadata, Viewport } from 'next';
import { DM_Sans } from 'next/font/google';
import { BRAND_NAME } from '@alcamist/shared';
import './globals.css';

const sansBody = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans-body',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: `${BRAND_NAME} Admin`,
  description: 'Private operations dashboard.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={sansBody.variable}>
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
