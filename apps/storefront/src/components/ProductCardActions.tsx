'use client';

import { useRouter } from 'next/navigation';
import { ArrowRight, Plus } from 'lucide-react';
import { useCartStore } from '@/lib/cart-store';

export function ProductCardActions({
  item,
  inStock,
  chipBg,
  chipBorder,
  text,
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
  chipBg: string;
  chipBorder: string;
  text: string;
  buttonBg: string;
  buttonText: string;
}) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);

  const handleAdd = (buyNow = false) => {
    addItem(item);
    if (buyNow) router.push('/checkout');
  };

  return (
    <div className="mt-4 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:gap-2.5">
      <button
        type="button"
        onClick={() => handleAdd(false)}
        disabled={!inStock}
        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-full px-3 py-2.5 text-xs font-extrabold uppercase tracking-[0.06em] transition-transform active:scale-[0.96] [@media(hover:hover)]:hover:scale-[1.03] disabled:opacity-45"
        style={{
          backgroundColor: chipBg,
          color: text,
          border: `1.5px solid ${chipBorder}`,
        }}
      >
        <Plus className="h-3.5 w-3.5 shrink-0" /> Quick Add
      </button>
      <button
        type="button"
        onClick={() => handleAdd(true)}
        disabled={!inStock}
        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-full px-3 py-2.5 text-xs font-extrabold uppercase tracking-[0.06em] transition-transform active:scale-[0.96] [@media(hover:hover)]:hover:scale-[1.03] disabled:opacity-45"
        style={{ backgroundColor: buttonBg, color: buttonText }}
      >
        Buy Now <ArrowRight className="h-3.5 w-3.5 shrink-0" />
      </button>
    </div>
  );
}
