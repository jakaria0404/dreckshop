import { useEffect, useState } from "react";
import { featuredSpecial } from "@/data/home";
import type { Product } from "@/data/home";

const KEY = "dreck.special-product.v1";

export type SpecialProductConfig = {
  title: string;
  badge?: string;
  price: number;
  original?: number;
  discount?: number;
  gradient: string;
};

export const GRADIENT_PRESETS: { label: string; value: string }[] = [
  { label: "Red",    value: "bg-gradient-to-br from-rose-700 to-rose-950" },
  { label: "Purple", value: "bg-gradient-to-br from-violet-600 to-fuchsia-950" },
  { label: "Green",  value: "bg-gradient-to-br from-emerald-600 to-emerald-950" },
  { label: "Orange", value: "bg-gradient-to-br from-orange-600 to-amber-900" },
  { label: "Blue",   value: "bg-gradient-to-br from-sky-700 to-indigo-950" },
  { label: "Slate",  value: "bg-gradient-to-br from-slate-700 to-slate-950" },
  { label: "Pink",   value: "bg-gradient-to-br from-pink-600 to-rose-900" },
  { label: "Teal",   value: "bg-gradient-to-br from-teal-600 to-cyan-950" },
];

export const defaultSpecialProduct: SpecialProductConfig = {
  title: featuredSpecial.title,
  badge: featuredSpecial.badge,
  price: featuredSpecial.price,
  original: featuredSpecial.original,
  discount: featuredSpecial.discount,
  gradient: featuredSpecial.gradient,
};

export function loadSpecialProduct(): SpecialProductConfig {
  if (typeof window === "undefined") return defaultSpecialProduct;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaultSpecialProduct;
    return { ...defaultSpecialProduct, ...JSON.parse(raw) };
  } catch {
    return defaultSpecialProduct;
  }
}

export function saveSpecialProduct(cfg: SpecialProductConfig) {
  window.localStorage.setItem(KEY, JSON.stringify(cfg));
  window.dispatchEvent(new Event("special-product:updated"));
}

export function toProduct(cfg: SpecialProductConfig): Product {
  return {
    id: "special-product",
    title: cfg.title,
    badge: cfg.badge,
    price: cfg.price,
    original: cfg.original,
    discount: cfg.discount,
    gradient: cfg.gradient,
  };
}

export function useSpecialProduct(): Product {
  const [cfg, setCfg] = useState<SpecialProductConfig>(defaultSpecialProduct);
  useEffect(() => {
    setCfg(loadSpecialProduct());
    const handler = () => setCfg(loadSpecialProduct());
    window.addEventListener("special-product:updated", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("special-product:updated", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);
  return toProduct(cfg);
}
