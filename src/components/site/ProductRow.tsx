import type { Product } from "@/data/home";
import { ProductCard } from "./ProductCard";

export function ProductRow({ items }: { items: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {items.map((p, i) => (
        <ProductCard key={`${p.id}-${i}`} p={p} />
      ))}
    </div>
  );
}
