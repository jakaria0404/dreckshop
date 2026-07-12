import { createFileRoute } from "@tanstack/react-router";
import { Heart, Trash2 } from "lucide-react";
import { allProducts } from "@/data/home";
import { ProductCard } from "@/components/site/ProductCard";
import { useWishlist } from "@/hooks/use-wishlist";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/account/wishlist")({
  component: WishlistPage,
});

function WishlistPage() {
  const { wishlistIds, removeFromWishlist, clearWishlist } = useWishlist();
  const items = wishlistIds
    .map((id) => allProducts.find((product) => product.id === id))
    .filter((product): product is (typeof allProducts)[number] => Boolean(product));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Wishlist</h2>
          <p className="mt-1 text-sm text-muted-foreground">{items.length} saved product{items.length === 1 ? "" : "s"}</p>
        </div>
        {items.length > 0 && (
          <Button type="button" variant="outline" size="sm" onClick={clearWishlist}>
            <Trash2 className="h-4 w-4" /> Clear all
          </Button>
        )}
      </div>

      {items.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((product) => (
            <div key={product.id} className="relative">
              <ProductCard p={product} />
              <button
                type="button"
                aria-label={`Remove ${product.title} from wishlist`}
                onClick={() => removeFromWishlist(product.id)}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md border border-border py-2 text-xs font-semibold text-muted-foreground transition hover:border-destructive/50 hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-8 flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-16 text-center">
          <Heart className="h-10 w-10 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">Your wishlist is empty.</p>
        </div>
      )}
    </div>
  );
}
