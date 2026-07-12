import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ImageOff, ShoppingCart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Row = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  regular_price: number | null;
  sale_price: number | null;
};

/**
 * Fetches published products belonging to a category (by slug) — including
 * any descendant sub-categories — and renders a horizontal-style grid.
 * Returns null when nothing has been uploaded yet, so the homepage shows
 * no empty placeholder cards.
 */
export function DbProductRow({ categorySlug, limit = 10 }: { categorySlug?: string; limit?: number }) {
  const [items, setItems] = useState<Row[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let categoryIds: string[] | null = null;
      if (categorySlug) {
        const { data: cat } = await supabase
          .from("categories")
          .select("id")
          .eq("slug", categorySlug)
          .maybeSingle();
        if (!cat) { if (!cancelled) setItems([]); return; }

        const { data: allCats } = await supabase
          .from("categories")
          .select("id,parent_id");
        const map: Record<string, string[]> = {};
        for (const c of (allCats ?? []) as any[]) {
          const k = c.parent_id ?? "_root";
          (map[k] ||= []).push(c.id);
        }
        const ids = new Set<string>([cat.id]);
        const walk = (id: string) => { for (const c of map[id] ?? []) { ids.add(c); walk(c); } };
        walk(cat.id);
        categoryIds = Array.from(ids);
      }

      let query = supabase
        .from("products")
        .select("id,name,slug,image_url,regular_price,sale_price")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (categoryIds) query = query.in("category_id", categoryIds);
      const { data: prods } = await query;
      if (!cancelled) setItems((prods ?? []) as Row[]);
    })();
    return () => { cancelled = true; };
  }, [categorySlug, limit]);


  if (items === null || items.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {items.map((p) => <Card key={p.id} p={p} />)}
    </div>
  );
}

/** Wrapper section — renders title + row, but only when the row would render. */
export function DbProductSection({ title, categorySlug, limit }: { title: string; categorySlug: string; limit?: number }) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: cat } = await supabase.from("categories").select("id").eq("slug", categorySlug).maybeSingle();
      if (!cat) { if (!cancelled) setCount(0); return; }
      const { count: c } = await supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .eq("category_id", cat.id)
        .eq("status", "published");
      if (!cancelled) setCount(c ?? 0);
    })();
    return () => { cancelled = true; };
  }, [categorySlug]);

  if (count === null || count === 0) return null;
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold sm:text-xl">{title}</h2>
        <Link to="/category/$slug" params={{ slug: categorySlug }} className="text-xs font-medium text-primary hover:underline">View all →</Link>
      </div>
      <DbProductRow categorySlug={categorySlug} limit={limit} />
    </section>
  );
}

function Card({ p }: { p: Row }) {
  const price = p.sale_price ?? p.regular_price;
  const original = p.sale_price ? p.regular_price : null;
  const discount = p.sale_price && p.regular_price && p.regular_price > p.sale_price
    ? Math.round(((p.regular_price - p.sale_price) / p.regular_price) * 100)
    : null;
  return (
    <Link to="/product/$slug" params={{ slug: p.slug }} className="group flex h-full flex-col rounded-xl border border-border bg-card p-3 transition hover:border-primary/40">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-md bg-muted">
        {p.image_url ? (
          <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center text-muted-foreground"><ImageOff className="h-8 w-8" /></div>
        )}
      </div>
      <h3 className="mt-3 line-clamp-1 text-sm font-medium text-foreground group-hover:text-primary">{p.name}</h3>
      <div className="mt-1 flex items-center gap-2">
        {price != null && <span className="text-sm font-bold text-success">{price}৳</span>}
        {discount && <span className="rounded bg-destructive/15 px-1.5 py-0.5 text-[10px] font-semibold text-destructive">-{discount}%</span>}
      </div>
      {original && <div className="text-xs text-muted-foreground line-through">{original}৳</div>}
      <span className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-md bg-primary py-1.5 text-xs font-semibold text-primary-foreground group-hover:brightness-110">
        <ShoppingCart className="h-3.5 w-3.5" /> Buy Now
      </span>
    </Link>
  );
}
