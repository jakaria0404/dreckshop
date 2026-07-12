import { Heart, ShoppingCart } from "lucide-react";
import type { Product } from "@/data/home";
import { useLocale } from "@/hooks/use-locale";
import { formatMoney, resolvePrice } from "@/lib/price";
import { useWishlist } from "@/hooks/use-wishlist";

export function ProductArt({ p, className = "" }: { p: Product; className?: string }) {
  return (
    <div className={`relative grid place-items-center overflow-hidden rounded-md ${p.gradient} ${className}`}>
      {p.badge && (
        <span className="px-3 text-center text-lg font-black uppercase tracking-tight text-white/95 drop-shadow">
          {p.badge}
        </span>
      )}
      {/* subtle vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.18),transparent_60%)]" />
    </div>
  );
}

export function ProductCard({ p, showCart = false }: { p: Product; showCart?: boolean }) {
  const { currency } = useLocale();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { price, original } = resolvePrice(p, currency);
  const wished = isWishlisted(p.id);
  return (
    <div className="group flex h-full flex-col rounded-xl border border-border bg-card p-3 transition hover:border-primary/40">
      <div className="relative">
        <ProductArt p={p} className="aspect-[3/4] w-full" />
        <button
          type="button"
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={wished}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            toggleWishlist(p);
          }}
          className={`absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-background/70 backdrop-blur transition hover:text-primary ${
            wished ? "text-destructive" : "text-foreground/70"
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${wished ? "fill-current" : ""}`} />
        </button>
      </div>
      <h3 className="mt-3 line-clamp-1 text-sm font-medium text-foreground">{p.title}</h3>
      <div className="mt-1 flex items-center gap-2">
        <span className="text-sm font-bold text-success">{formatMoney(price, currency)}</span>
        {p.discount && (
          <span className="rounded bg-destructive/15 px-1.5 py-0.5 text-[10px] font-semibold text-destructive">
            -{p.discount}%
          </span>
        )}
      </div>
      {original && (
        <div className="text-xs text-muted-foreground line-through">{formatMoney(original, currency)}</div>
      )}
      {showCart ? (
        <button className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-md bg-primary py-1.5 text-xs font-semibold text-primary-foreground hover:brightness-110">
          <ShoppingCart className="h-3.5 w-3.5" /> Add to cart
        </button>
      ) : (
        <button className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-md bg-primary py-1.5 text-xs font-semibold text-primary-foreground hover:brightness-110">
          <ShoppingCart className="h-3.5 w-3.5" /> Buy Now
        </button>
      )}
    </div>
  );
}
