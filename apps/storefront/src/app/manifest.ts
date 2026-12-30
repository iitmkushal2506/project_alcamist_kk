import type { MetadataRoute } from 'next';
import { BRAND_NAME, BRAND_TAGLINE } from '@alcamist/shared/constants';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND_NAME} — Everyday Alum Personal Care`,
    short_name: BRAND_NAME,
    description: BRAND_TAGLINE,
    start_url: '/',
    display: 'standalone',
    background_color: '#FFFFFF',
    theme_color: '#00875A',
    lang: 'en-IN',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
