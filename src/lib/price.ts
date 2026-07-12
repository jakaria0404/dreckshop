import { CURRENCIES, type CurrencyCode } from "@/hooks/use-locale";
import type { Product } from "@/data/home";

export function symbolFor(code: CurrencyCode) {
  return CURRENCIES.find((c) => c.code === code)?.symbol ?? "";
}

/**
 * Resolve a product's display price for the active currency.
 * Uses admin-set per-currency price when available, otherwise falls back to the BDT base price.
 * No automatic FX conversion — prices shown are exactly what the admin entered.
 */
export function resolvePrice(p: Product, currency: CurrencyCode) {
  const entry = p.prices?.[currency];
  const price = entry?.price ?? p.price;
  const original = entry?.original ?? p.original;
  return { price, original, symbol: symbolFor(currency), currency };
}

export function formatMoney(amount: number, currency: CurrencyCode) {
  const symbol = symbolFor(currency);
  const value = amount.toLocaleString(undefined, { maximumFractionDigits: 2 });
  // BDT shows symbol after; others before.
  return currency === "BDT" ? `${value}${symbol}` : `${symbol}${value}`;
}
