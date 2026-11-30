"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CartItem, Product } from "@/types/database";

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (product: Product, quantity?: number) => void;
  incrementItem: (productId: string) => void;
  decrementItem: (productId: string) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  /**
   * Re-base stored items on fresh product rows, keeping quantities.
   * Items whose product no longer exists are dropped. Returns true when
   * anything actually changed, so the caller can tell the customer.
   */
  syncItems: (products: Product[]) => boolean;
  totalItems: () => number;
  totalPrice: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
      addItem: (product, quantity = 1) => {
        if (!product.in_stock || quantity < 1) {
          return;
        }

        set((state) => {
          const existingItem = state.items.find(
            (item) => item.id === product.id
          );

          if (existingItem) {
            return {
              items: state.items.map((item) =>
                item.id === product.id
                  ? { ...item, quantity: item.quantity + quantity }
                  : item
              ),
            };
          }

          return {
            items: [...state.items, { ...product, quantity }],
          };
        });
      },
      incrementItem: (productId) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === productId && item.in_stock
              ? { ...item, quantity: item.quantity + 1 }
              : item
          ),
        })),
      decrementItem: (productId) =>
        set((state) => ({
          items: state.items
            .map((item) =>
              item.id === productId
                ? { ...item, quantity: item.quantity - 1 }
                : item
            )
            .filter((item) => item.quantity > 0),
        })),
      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== productId),
        })),
      clearCart: () => set({ items: [] }),
      syncItems: (products) => {
        const previous = get().items;
        if (previous.length === 0) {
          return false;
        }

        const byId = new Map(products.map((product) => [product.id, product]));

        const next = previous.flatMap((item) => {
          const fresh = byId.get(item.id);
          // The product was deleted from the catalog. Drop it rather than
          // let someone order something the shop no longer sells.
          if (!fresh) {
            return [];
          }

          return [{ ...fresh, quantity: item.quantity }];
        });

        const changed =
          next.length !== previous.length ||
          next.some((item, index) => {
            const before = previous[index];
            return (
              item.price !== before.price ||
              item.in_stock !== before.in_stock ||
              item.name !== before.name ||
              item.unit_label !== before.unit_label
            );
          });

        if (changed) {
          set({ items: next });
        }

        return changed;
      },
      totalItems: () =>
        get().items.reduce((total, item) => total + item.quantity, 0),
      totalPrice: () =>
        get().items.reduce(
          (total, item) => total + item.price * item.quantity,
          0
        ),
    }),
    {
      name: "shubh-maithil-cart",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ items: state.items }),
    }
  )
);
