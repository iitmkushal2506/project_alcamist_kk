'use client';

import { ShoppingBag } from 'lucide-react';
import { useCartStore } from '@/lib/cart-store';

export function ProductCardActions({
  item,
  inStock,
  buttonBg,
  buttonText,
}: {
  item: {
    variantId: string;
    productId: string;
    productSlug: string;
    productName: string;
    variantTitle: string;
    category: string;
    sku: string;
    packQuantity: number;
    mrpPaise: number;
    pricePaise: number;
    maxStock: number;
  };
  inStock: boolean;
  chipBg?: string;
  chipBorder?: string;
  text?: string;
  buttonBg: string;
  buttonText: string;
}) {
  const addItem = useCartStore((s) => s.addItem);

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => addItem(item)}
        disabled={!inStock}
        className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-extrabold uppercase tracking-[0.08em] transition-transform active:scale-[0.97] [@media(hover:hover)]:hover:scale-[1.02] disabled:opacity-45"
        style={{ backgroundColor: buttonBg, color: buttonText }}
      >
        <ShoppingBag className="h-4 w-4 shrink-0" />
        {inStock ? 'Add to Cart' : 'Out of Stock'}
      </button>
    </div>
  );
}
