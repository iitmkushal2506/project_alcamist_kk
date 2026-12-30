'use client';

import dynamic from 'next/dynamic';
import type { CheckoutMode } from '@alcamist/shared';
import { useCartStore } from '@/lib/cart-store';

const LazyCartDrawer = dynamic(
  () => import('./CartDrawer').then((m) => m.CartDrawer),
  { ssr: false },
);

/**
 * Only downloads the CartDrawer chunk once the user actually opens the bag.
 * Zero initial JS penalty on homepage & product page loads.
 */
export function CartDrawerLoader({
  freeShippingThresholdPaise,
  flatShippingFeePaise,
  checkoutMode = 'prebooking',
}: {
  freeShippingThresholdPaise: number;
  flatShippingFeePaise: number;
  checkoutMode?: CheckoutMode;
}) {
  const isOpen = useCartStore((s) => s.isOpen);
  if (!isOpen) return null;

  return (
    <LazyCartDrawer
      freeShippingThresholdPaise={freeShippingThresholdPaise}
      flatShippingFeePaise={flatShippingFeePaise}
      checkoutMode={checkoutMode}
    />
  );
}
