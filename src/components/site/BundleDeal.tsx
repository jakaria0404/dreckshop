import { bundleItems } from "@/data/home";
import { ProductArt } from "./ProductCard";
import { ShoppingCart } from "lucide-react";
import { useLocale } from "@/hooks/use-locale";
import { formatMoney, resolvePrice } from "@/lib/price";

export function BundleDeal() {
  const { currency } = useLocale();
  const resolved = bundleItems.map((p) => resolvePrice(p, currency));
  const total = resolved.reduce((sum, r) => sum + r.price, 0);
  const save = resolved.reduce((sum, r) => sum + Math.max(0, (r.original ?? r.price) - r.price), 0);

  return (
    <section>
      <h2 className="mb-5 text-lg font-semibold tracking-tight sm:text-xl">Exclusive bundle deals</h2>
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="grid items-center gap-4 lg:grid-cols-[1fr_260px]">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {bundleItems.map((p, i) => {
              const r = resolved[i];
              return (
                <div key={i} className="rounded-lg border border-border bg-background/40 p-2">
                  <ProductArt p={p} className="aspect-[3/4] w-full" />
                  <p className="mt-2 line-clamp-1 text-xs font-medium">{p.title}</p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-xs font-bold text-success">{formatMoney(r.price, currency)}</span>
                    {p.discount && (
                      <span className="rounded bg-destructive/15 px-1 py-0.5 text-[9px] font-semibold text-destructive">
                        -{p.discount}%
                      </span>
                    )}
                  </div>
                  {r.original && (
                    <div className="text-[10px] text-muted-foreground line-through">
                      {formatMoney(r.original, currency)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex flex-col gap-3 rounded-xl bg-background/40 p-5 text-center">
            <div>
              <p className="text-xs text-muted-foreground">Bundle Total</p>
              <p className="text-3xl font-extrabold text-success">{formatMoney(total, currency)}</p>
              <p className="mt-1 text-xs text-primary">Your Save {formatMoney(save, currency)}</p>
            </div>
            <button className="inline-flex items-center justify-center gap-2 rounded-md bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110">
              <ShoppingCart className="h-4 w-4" /> Add to cart
            </button>
            <button className="rounded-md border border-border py-2 text-xs text-foreground/80 hover:bg-muted/40">
              View Details
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
