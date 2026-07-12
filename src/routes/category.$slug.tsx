import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, ShoppingCart, ImageOff } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import { toast } from "sonner";

export const Route = createFileRoute("/category/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} — Dreck Shop` },
    ],
  }),
  component: CategoryPage,
});

type Cat = { id: string; name: string; slug: string; parent_id: string | null };
type Prod = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  regular_price: number | null;
  sale_price: number | null;
  category_id: string | null;
};

function CategoryPage() {
  const { slug } = Route.useParams();
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<Cat | null>(null);
  const [subcats, setSubcats] = useState<Cat[]>([]);
  const [products, setProducts] = useState<Prod[]>([]);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setNotFound(false);
      const { data: cat } = await supabase
        .from("categories")
        .select("id,name,slug,parent_id")
        .eq("slug", slug)
        .maybeSingle();
      if (cancelled) return;

      if (!cat) {
        setCategory(null);
        setSubcats([]);
        setProducts([]);
        setNotFound(true);
        setLoading(false);
        return;
      }

      setCategory(cat as Cat);

      // descendants
      const { data: allCats } = await supabase
        .from("categories")
        .select("id,name,slug,parent_id");
      const map: Record<string, Cat[]> = {};
      for (const c of (allCats ?? []) as Cat[]) {
        const k = c.parent_id ?? "_root";
        (map[k] ||= []).push(c);
      }
      const ids = new Set<string>([cat.id]);
      const walk = (id: string) => {
        for (const c of map[id] ?? []) {
          ids.add(c.id);
          walk(c.id);
        }
      };
      walk(cat.id);
      setSubcats(map[cat.id] ?? []);

      const { data: prods } = await supabase
        .from("products")
        .select("id,name,slug,image_url,regular_price,sale_price,category_id")
        .in("category_id", Array.from(ids))
        .eq("status", "published")
        .order("created_at", { ascending: false });
      if (cancelled) return;
      setProducts((prods ?? []) as Prod[]);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return (
    <SiteLayout>
      <div className="mx-auto max-w-[1280px] px-4 py-10">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : notFound ? (
          <div className="rounded-xl border border-border bg-card p-10 text-center">
            <h1 className="text-2xl font-bold">Category not found</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              The category "{slug}" does not exist. Create it in the admin dashboard.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h1 className="text-3xl font-bold">{category?.name}</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {products.length} product{products.length === 1 ? "" : "s"}
                {subcats.length > 0 && ` • ${subcats.length} sub-categor${subcats.length === 1 ? "y" : "ies"}`}
              </p>
            </div>

            {subcats.length > 0 && (
              <div className="mb-8 flex flex-wrap gap-2">
                {subcats.map((s) => (
                  <Link
                    key={s.id}
                    to="/category/$slug"
                    params={{ slug: s.slug }}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary hover:text-primary"
                  >
                    {s.name}
                  </Link>
                ))}
              </div>
            )}

            {products.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
                No products in this category yet.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {products.map((p) => (
                  <ProductCard key={p.id} p={p} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </SiteLayout>
  );
}

function ProductCard({ p }: { p: Prod }) {
  const price = p.sale_price ?? p.regular_price;
  const original = p.sale_price ? p.regular_price : null;
  const discount =
    p.sale_price && p.regular_price && p.regular_price > p.sale_price
      ? Math.round(((p.regular_price - p.sale_price) / p.regular_price) * 100)
      : null;

  return (
    <div className="group flex h-full flex-col rounded-xl border border-border bg-card p-3 transition hover:border-primary/40">
      <Link to="/product/$slug" params={{ slug: p.slug }} className="block">
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-md bg-muted">
          {p.image_url ? (
            <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full w-full place-items-center text-muted-foreground">
              <ImageOff className="h-8 w-8" />
            </div>
          )}
        </div>
        <h3 className="mt-3 line-clamp-2 text-sm font-medium text-foreground hover:text-primary">{p.name}</h3>
      </Link>
      <div className="mt-1 flex items-center gap-2">
        {price != null && <span className="text-sm font-bold text-success">{price}৳</span>}
        {discount && (
          <span className="rounded bg-destructive/15 px-1.5 py-0.5 text-[10px] font-semibold text-destructive">
            -{discount}%
          </span>
        )}
      </div>
      {original && <div className="text-xs text-muted-foreground line-through">{original}৳</div>}
      <BuyNowButton p={p} price={price ?? 0} />
    </div>
  );
}


function BuyNowButton({ p, price }: { p: Prod; price: number }) {
  const navigate = useNavigate();
  const add = useCart((s) => s.add);
  return (
    <button
      type="button"
      onClick={() => {
        if (!(price > 0)) {
          toast.error("This product is not available for purchase");
          return;
        }
        add({
          productId: p.id,
          name: p.name,
          image: p.image_url,
          price,
          qty: 1,
          fulfillmentType: "manual",
        });
        navigate({ to: "/checkout" });
      }}
      className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-md bg-primary py-1.5 text-xs font-semibold text-primary-foreground hover:brightness-110"
    >
      <ShoppingCart className="h-3.5 w-3.5" /> Buy Now
    </button>
  );
}
