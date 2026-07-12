import type { Product } from "@/data/home";
import { ProductCard, ProductArt } from "./ProductCard";
import { ShoppingCart, Heart } from "lucide-react";
import { useLocale } from "@/hooks/use-locale";
import { formatMoney, resolvePrice } from "@/lib/price";
import { useWishlist } from "@/hooks/use-wishlist";

/**
 * Layout: one tall featured card on the left + grid of small cards on the right.
 * Matches "Special Offer", "Pc Games", "Recommended for You" sections.
 */
export function FeaturedSplit({
  featured,
  items,
  cols = 4,
  rows = 2,
  cta,
}: {
  featured: Product;
  items: Product[];
  cols?: 4;
  rows?: 1 | 2;
  cta?: { label: string; gradient?: string } | null;
}) {
  const { currency } = useLocale();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const featuredPrice = resolvePrice(featured, currency);
  const featuredWished = isWishlisted(featured.id);
  return (
    <div className="grid gap-3 sm:gap-4 lg:grid-cols-[260px_1fr]">
      {/* Featured tall card */}
      {cta ? (
        <FeaturedCTA gradient={cta.gradient} label={cta.label} />
      ) : (
        <div className="flex flex-col rounded-xl border border-border bg-card p-3">
          <div className="relative">
            <ProductArt p={featured} className="aspect-[16/10] w-full sm:aspect-[3/4]" />
            <button
              type="button"
              aria-label={featuredWished ? "Remove from wishlist" : "Add to wishlist"}
              aria-pressed={featuredWished}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                toggleWishlist(featured);
              }}
              className={`absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-background/70 backdrop-blur transition hover:text-primary ${
                featuredWished ? "text-destructive" : "text-foreground/70"
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${featuredWished ? "fill-current" : ""}`} />
            </button>
          </div>
          <h3 className="mt-3 line-clamp-1 text-sm font-medium">{featured.title}</h3>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-sm font-bold text-success">{formatMoney(featuredPrice.price, currency)}</span>
            {featured.discount && (
              <span className="rounded bg-destructive/15 px-1.5 py-0.5 text-[10px] font-semibold text-destructive">
                -{featured.discount}%
              </span>
            )}
          </div>
          {featuredPrice.original && (
            <div className="text-xs text-muted-foreground line-through">{formatMoney(featuredPrice.original, currency)}</div>
          )}
          <button className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-md bg-primary py-1.5 text-xs font-semibold text-primary-foreground hover:brightness-110">
            <ShoppingCart className="h-3.5 w-3.5" /> Buy Now
          </button>
        </div>
      )}

      {/* Small product grid */}
      <div
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
        style={{ gridAutoRows: rows === 2 ? "1fr" : undefined }}
      >
        {items.slice(0, cols * rows).map((p, idx) => (
          <ProductCard key={`${p.id}-${idx}`} p={p} />
        ))}
      </div>
    </div>
  );
}

function FeaturedCTA({ gradient, label }: { gradient?: string; label: string }) {
  return (
    <button
      className={`relative flex flex-col items-center justify-center overflow-hidden rounded-xl p-4 text-center min-h-[140px] sm:min-h-[200px] sm:p-6 lg:min-h-[340px] ${
        gradient ?? "bg-gradient-to-br from-violet-700 via-purple-800 to-fuchsia-900"
      }`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-white/70">Special Deal</p>
      <h3 className="mt-2 text-2xl font-black uppercase leading-none text-white sm:text-3xl">{label}</h3>
      <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-xs font-bold text-primary-foreground">
        BUY NOW
      </span>
      <div className="pointer-events-none absolute -bottom-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
    </button>
  );
}
