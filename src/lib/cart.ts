/**
 * Unified cart store — works for every product type on the site.
 *
 * - Persists to localStorage so the cart survives tab switches & reloads.
 * - Each item carries enough metadata for the server to re-validate price
 *   AND to dispatch fulfillment after payment (license key / BBIX proxy /
 *   game top-up / manual / physical).
 *
 * BBIX bypass items have `productId === null` and put the proxy config in
 * `meta` (speed, duration, server, username, password). Regular catalog
 * items carry the product / variation IDs.
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type FulfillmentType =
  | "license_key"
  | "bbix_proxy"
  | "game_topup"
  | "manual"
  | "physical";

export type CartItem = {
  key: string;
  productId: string | null;
  variationId?: string | null;
  name: string;
  image?: string | null;
  price: number;
  qty: number;
  fulfillmentType: FulfillmentType;
  /** Visible to customer in the order: e.g. Game UID, email, etc. */
  customFields?: Record<string, unknown>;
  /** Server-only fulfillment metadata (BBIX config, top-up player id, etc.) */
  meta?: Record<string, unknown>;
};

type CartState = {
  items: CartItem[];
  add: (item: Omit<CartItem, "key"> & { key?: string }) => void;
  remove: (key: string) => void;
  setQty: (key: string, qty: number) => void;
  clear: () => void;
  /** Replace cart with exactly these items (used for "Buy Now" flows). */
  replace: (items: Array<Omit<CartItem, "key"> & { key?: string }>) => void;
};

function makeKey(seed: Omit<CartItem, "key">) {
  const base = `${seed.productId ?? "_"}|${seed.variationId ?? "_"}|${seed.fulfillmentType}`;
  // BBIX & top-ups should never merge — they're per-config one-shot purchases
  if (seed.fulfillmentType === "bbix_proxy" || seed.fulfillmentType === "game_topup") {
    return `${base}|${Math.random().toString(36).slice(2, 10)}`;
  }
  return base;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (incoming) =>
        set((state) => {
          const key = incoming.key ?? makeKey(incoming as Omit<CartItem, "key">);
          const existing = state.items.find((i) => i.key === key);
          if (existing && incoming.fulfillmentType !== "bbix_proxy" && incoming.fulfillmentType !== "game_topup") {
            return {
              items: state.items.map((i) =>
                i.key === key ? { ...i, qty: i.qty + (incoming.qty || 1) } : i,
              ),
            };
          }
          return { items: [...state.items, { ...(incoming as CartItem), key, qty: incoming.qty || 1 }] };
        }),
      remove: (key) => set((s) => ({ items: s.items.filter((i) => i.key !== key) })),
      setQty: (key, qty) =>
        set((s) => ({
          items: s.items.map((i) => (i.key === key ? { ...i, qty: Math.max(1, qty) } : i)),
        })),
      clear: () => set({ items: [] }),
      replace: (items) =>
        set({
          items: items.map((i) => ({
            ...(i as CartItem),
            key: i.key ?? makeKey(i as Omit<CartItem, "key">),
            qty: i.qty || 1,
          })),
        }),
    }),
    {
      name: "dreck:cart:v1",
      storage: createJSONStorage(() => {
        if (typeof window === "undefined") {
          return {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
          };
        }
        return window.localStorage;
      }),
    },
  ),
);

export function cartSubtotal(items: CartItem[]) {
  return items.reduce((sum, i) => sum + i.price * i.qty, 0);
}
