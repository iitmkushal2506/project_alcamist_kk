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

export interface CartComboSelection {
  slotId: string;
  slotLabel: string;
  variantId: string;
  productName: string;
  variantTitle: string;
  category: string;
  sku: string;
  mrpPaise: number;
  pricePaise: number;
}

export interface CartComboItem {
  key: string; // deterministic key from comboId + selected variant IDs
  comboId: string;
  comboTitle: string;
  comboPricePaise: number;
  selections: CartComboSelection[];
  quantity: number;
}

interface CartStoreState {
  items: CartItem[];
  combos: CartComboItem[];
  isOpen: boolean;
  promoCode: string;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  addCombo: (combo: Omit<CartComboItem, 'quantity' | 'key'>, quantity?: number) => void;
  setItemQuantity: (variantId: string, quantity: number) => void;
  setComboQuantity: (key: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  removeCombo: (key: string) => void;
  setPromoCode: (code: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartStoreState>()(
  persist(
    (set) => ({
      items: [],
      combos: [],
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
      addCombo: (combo, quantity = 1) =>
        set((state) => {
          const key = `${combo.comboId}:${combo.selections.map((s) => s.variantId).join(',')}`;
          const existing = state.combos.find((c) => c.key === key);
          if (existing) {
            const nextQty = Math.min(existing.quantity + quantity, 10);
            return {
              isOpen: true,
              combos: state.combos.map((c) =>
                c.key === key ? { ...c, ...combo, key, quantity: nextQty } : c,
              ),
            };
          }
          return {
            isOpen: true,
            combos: [...state.combos, { ...combo, key, quantity: Math.min(Math.max(quantity, 1), 10) }],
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
      setComboQuantity: (key, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return { combos: state.combos.filter((c) => c.key !== key) };
          }
          return {
            combos: state.combos.map((c) =>
              c.key === key ? { ...c, quantity: Math.min(quantity, 10) } : c,
            ),
          };
        }),
      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((i) => i.variantId !== variantId),
        })),
      removeCombo: (key) =>
        set((state) => ({
          combos: state.combos.filter((c) => c.key !== key),
        })),
      setPromoCode: (promoCode) => set({ promoCode: promoCode.toUpperCase() }),
      clearCart: () => set({ items: [], combos: [], promoCode: '' }),
    }),
    {
      name: 'alcamist-cart-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        combos: state.combos,
        promoCode: state.promoCode,
      }),
    },
  ),
);
