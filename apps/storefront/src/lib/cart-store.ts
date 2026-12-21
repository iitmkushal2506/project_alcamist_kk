'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface CartItem {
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
  quantity: number;
  maxStock: number;
  imageUrl?: string | null;
}

interface CartStoreState {
  items: CartItem[];
  isOpen: boolean;
  promoCode: string;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  setItemQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  setPromoCode: (code: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartStoreState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      promoCode: '',
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((s) => ({ isOpen: !s.isOpen })),
      addItem: (item, quantity = 1) =>
        set((state) => {
          const existing = state.items.find((i) => i.variantId === item.variantId);
          if (existing) {
            const nextQty = Math.min(existing.quantity + quantity, Math.max(item.maxStock, 1), 20);
            return {
              isOpen: true,
              items: state.items.map((i) =>
                i.variantId === item.variantId ? { ...i, ...item, quantity: nextQty } : i,
              ),
            };
          }
          const initialQty = Math.min(Math.max(quantity, 1), Math.max(item.maxStock, 1), 20);
          return {
            isOpen: true,
            items: [...state.items, { ...item, quantity: initialQty }],
          };
        }),
      setItemQuantity: (variantId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return { items: state.items.filter((i) => i.variantId !== variantId) };
          }
          return {
            items: state.items.map((i) =>
              i.variantId === variantId
                ? { ...i, quantity: Math.min(quantity, Math.max(i.maxStock, 1), 20) }
                : i,
            ),
          };
        }),
      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((i) => i.variantId !== variantId),
        })),
      setPromoCode: (promoCode) => set({ promoCode: promoCode.toUpperCase() }),
      clearCart: () => set({ items: [], promoCode: '' }),
    }),
    {
      name: 'alcamist-cart-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items, promoCode: state.promoCode }),
    },
  ),
);
