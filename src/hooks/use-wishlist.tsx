import { useCallback, useEffect, useMemo, useState } from "react";
import type { Product } from "@/data/home";

const WISHLIST_KEY = "dreckshop:wishlist";
const WISHLIST_EVENT = "dreckshop:wishlist-changed";

function readWishlistIds() {
  if (typeof window === "undefined") return [] as string[];
  try {
    const raw = window.localStorage.getItem(WISHLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [] as string[];
  }
}

function writeWishlistIds(ids: string[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids));
  window.dispatchEvent(new CustomEvent(WISHLIST_EVENT));
}

export function useWishlist() {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setIds(readWishlistIds());
    sync();
    window.addEventListener(WISHLIST_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(WISHLIST_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const idSet = useMemo(() => new Set(ids), [ids]);

  const toggleWishlist = useCallback((product: Product) => {
    const current = readWishlistIds();
    const next = current.includes(product.id)
      ? current.filter((id) => id !== product.id)
      : [product.id, ...current];
    writeWishlistIds(next);
    setIds(next);
  }, []);

  const removeFromWishlist = useCallback((productId: string) => {
    const next = readWishlistIds().filter((id) => id !== productId);
    writeWishlistIds(next);
    setIds(next);
  }, []);

  const clearWishlist = useCallback(() => {
    writeWishlistIds([]);
    setIds([]);
  }, []);

  return {
    wishlistIds: ids,
    wishlistCount: ids.length,
    isWishlisted: (productId: string) => idSet.has(productId),
    toggleWishlist,
    removeFromWishlist,
    clearWishlist,
  };
}
