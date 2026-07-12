import type { Product } from "@/data/home";

export type ProductTab = "Featured" | "On sale" | "Top Rated";

// Day-of-year helper for deterministic auto-rotation.
function dayOfYear(d = new Date()) {
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const diff = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - start;
  return Math.floor(diff / 86_400_000);
}

// Rotates the array by N each day so a different subset surfaces every day.
function rotate<T>(arr: T[], offset: number) {
  if (arr.length === 0) return arr;
  const k = ((offset % arr.length) + arr.length) % arr.length;
  return [...arr.slice(k), ...arr.slice(0, k)];
}

export function filterByTab(items: Product[], tab: ProductTab): Product[] {
  switch (tab) {
    case "Featured": {
      // Admin-flagged new arrivals first, then newest by createdAt as fallback.
      const flagged = items.filter((p) => p.isNew);
      if (flagged.length) return flagged;
      return [...items].sort((a, b) =>
        (b.createdAt ?? "").localeCompare(a.createdAt ?? ""),
      );
    }
    case "On sale": {
      // Highest discount first; drop items with no discount.
      return items
        .filter((p) => (p.discount ?? 0) > 0 || (p.original && p.original > p.price))
        .sort((a, b) => (b.discount ?? 0) - (a.discount ?? 0));
    }
    case "Top Rated": {
      // Auto-rank by sales; auto-rotate daily so the front of the list cycles.
      const ranked = [...items].sort(
        (a, b) => (b.salesCount ?? 0) - (a.salesCount ?? 0),
      );
      return rotate(ranked, dayOfYear());
    }
  }
}
