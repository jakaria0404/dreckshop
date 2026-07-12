import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, ShoppingCart, Shield, Zap, MapPin, ImageOff, ChevronRight } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import { toast } from "sonner";
import { getTopupCatalogueByCode, createTopupOrder, validatePlayer } from "@/lib/g2bulk.functions";

export const Route = createFileRoute("/product/$slug")({
  head: ({ params }) => ({
    meta: [{ title: `${params.slug.replace(/-/g, " ")} — Dreck Shop` }],
  }),
  component: ProductPage,
});

type Product = {
  id: string;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  image_url: string | null;
  regular_price: number | null;
  sale_price: number | null;
  stock_status: string;
  stock_qty: number | null;
  type: string;
  topup_provider: string | null;
  topup_game_code: string | null;
  category_id: string | null;
};

type Pkg = { id: any; name: string; amount_usd: number; price_bdt: number };

function ProductPage() {
  const { slug } = Route.useParams();
  const navigate = useNavigate();
  const add = useCart((s) => s.add);
  const fetchCatalogue = useServerFn(getTopupCatalogueByCode);
  const placeTopup = useServerFn(createTopupOrder);
  const checkPlayer = useServerFn(validatePlayer);

  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);

  // top-up state
  const [packages, setPackages] = useState<Pkg[]>([]);
  const [pkgLoading, setPkgLoading] = useState(false);
  const [selectedPkg, setSelectedPkg] = useState<Pkg | null>(null);
  const [playerId, setPlayerId] = useState("");
  const [serverId, setServerId] = useState("");
  const [playerName, setPlayerName] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data: p } = await supabase.from("products").select("*").eq("slug", slug).maybeSingle();
      if (cancelled) return;
      if (!p) { setProduct(null); setLoading(false); return; }
      setProduct(p as Product);
      setLoading(false);

      if (p.category_id) {
        const { data: rel } = await supabase.from("products").select("*").eq("category_id", p.category_id).eq("status", "published").neq("id", p.id).limit(6);
        if (!cancelled) setRelated((rel ?? []) as Product[]);
      }

      if ((p as any).topup_provider === "g2bulk" && (p as any).topup_game_code) {
        setPkgLoading(true);
        try {
          // Prefer DB-managed packages (admin selling prices). Fall back to live G2Bulk.
          const { data: rows } = await supabase
            .from("product_topup_packages")
            .select("id,catalogue_name,amount_usd,base_price_bdt,custom_price_bdt,is_active,sort_order")
            .eq("product_id", p.id)
            .eq("is_active", true)
            .order("sort_order");
          if (rows && rows.length) {
            if (!cancelled) setPackages(rows.map((r: any) => ({
              id: r.id,
              name: r.catalogue_name,
              amount_usd: Number(r.amount_usd),
              price_bdt: Number(r.custom_price_bdt ?? r.base_price_bdt),
            })));
          } else {
            const r: any = await (fetchCatalogue as any)({ data: { code: (p as any).topup_game_code } });
            if (!cancelled) setPackages(r?.items ?? []);
          }
        } finally { if (!cancelled) setPkgLoading(false); }
      }
    })();
    return () => { cancelled = true; };
  }, [slug]);

  const isTopup = product?.topup_provider === "g2bulk" && !!product?.topup_game_code;

  async function handleValidate() {
    if (!product || !playerId.trim()) return;
    setValidating(true); setPlayerName(null);
    try {
      const r: any = await (checkPlayer as any)({ data: { game: product.topup_game_code!, user_id: playerId.trim(), server_id: serverId || undefined } });
      const nm = r?.player_name ?? r?.username ?? r?.name ?? null;
      if (nm) { setPlayerName(nm); toast.success(`Player found: ${nm}`); }
      else { toast.success("Player ID accepted"); setPlayerName("Validated"); }
    } catch (e: any) {
      toast.error(e?.message ?? "Validation failed");
    } finally { setValidating(false); }
  }

  async function handleBuyTopup() {
    if (!product || !selectedPkg) return toast.error("Pick a package");
    if (!playerId.trim()) return toast.error("Enter your Player ID");
    setSubmitting(true);
    try {
      const r: any = await (placeTopup as any)({
        data: {
          game_code: product.topup_game_code!,
          game_name: product.name,
          product_id: product.id,
          catalogue_name: selectedPkg.name,
          player_id: playerId.trim(),
          server_id: serverId || undefined,
        },
      });
      toast.success(`Order placed! ${r?.provider_order_id ? `ID: ${r.provider_order_id}` : ""}`);
      navigate({ to: "/account/orders" });
    } catch (e: any) {
      toast.error(e?.message ?? "Order failed");
    } finally { setSubmitting(false); }
  }

  function handleAddRegular() {
    if (!product) return;
    const price = product.sale_price ?? product.regular_price ?? 0;
    if (!(price > 0)) return toast.error("Product not available");
    add({ productId: product.id, name: product.name, image: product.image_url, price, qty: 1, fulfillmentType: "manual" });
    toast.success("Added to cart");
  }

  if (loading) return <SiteLayout><div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div></SiteLayout>;
  if (!product) return <SiteLayout><div className="mx-auto max-w-2xl px-4 py-20 text-center"><h1 className="text-2xl font-bold">Product not found</h1></div></SiteLayout>;

  const displayPrice = isTopup
    ? (selectedPkg ? selectedPkg.price_bdt : (product.regular_price ?? null))
    : (product.sale_price ?? product.regular_price);

  return (
    <SiteLayout>
      <div className="mx-auto max-w-[1280px] px-4 py-6">
        {/* Breadcrumb */}
        <nav className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
          <Link to="/" className="hover:text-primary">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <Link to="/categories" className="hover:text-primary">All Product</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground">{product.name}</span>
        </nav>

        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          {/* Image */}
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="aspect-[3/4] w-full overflow-hidden rounded-xl bg-muted">
              {product.image_url ? (
                <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center text-muted-foreground"><ImageOff className="h-12 w-12" /></div>
              )}
            </div>
          </div>

          {/* Details */}
          <div>
            <h1 className="text-3xl font-bold text-foreground">{product.name}</h1>
            {product.short_description && (
              <p className="mt-2 text-sm text-foreground/80">{product.short_description}</p>
            )}
            <p className="mt-2 border-b border-border pb-3 text-xs text-muted-foreground">
              Availability: <span className={product.stock_status === "in_stock" ? "font-semibold text-success" : "text-destructive"}>
                {product.stock_status === "in_stock" ? (product.stock_qty ? `${product.stock_qty} in stock` : "In stock") : "Out of stock"}
              </span>
            </p>

            <ul className="mt-4 space-y-2 text-sm text-foreground">
              <li className="flex items-center gap-2"><Shield className="h-4 w-4 text-sky-400" /> Safety Guarantee</li>
              <li className="flex items-center gap-2"><Zap className="h-4 w-4 text-yellow-400" /> Instant Delivery</li>
              <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-red-400" /> Bangladesh Region</li>
              <li className="flex items-center gap-2"><Shield className="h-4 w-4 text-sky-400" /> Safety Guarantee</li>
            </ul>

            {isTopup ? (
              <div className="mt-6 space-y-4">
                <div>
                  <Label className="mb-2 block border-b border-border pb-2 text-base font-semibold text-foreground">Select Your Package</Label>
                  {pkgLoading ? (
                    <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
                  ) : packages.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No packages available right now. Please try again later.</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {packages.map((pkg) => {
                        const active = selectedPkg?.name === pkg.name;
                        return (
                          <button
                            key={String(pkg.id) + pkg.name}
                            type="button"
                            onClick={() => setSelectedPkg(pkg)}
                            className={`rounded-lg border px-3 py-2.5 text-left text-sm transition ${active ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card text-foreground/80 hover:border-primary/60"}`}
                          >
                            <div className="font-medium">{pkg.name}</div>
                            <div className="text-xs text-success">{pkg.price_bdt}৳</div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label className="text-xs text-muted-foreground">Player ID</Label>
                    <Input value={playerId} onChange={(e) => setPlayerId(e.target.value)} placeholder="Enter in-game ID" />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Server / Zone ID (if any)</Label>
                    <Input value={serverId} onChange={(e) => setServerId(e.target.value)} placeholder="Optional" />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="outline" disabled={!playerId || validating} onClick={handleValidate}>
                    {validating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Validate
                  </Button>
                  {playerName && <span className="text-xs text-success">✓ {playerName}</span>}
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <Button onClick={handleBuyTopup} disabled={!selectedPkg || !playerId || submitting} size="lg" className="flex-1 bg-primary text-primary-foreground hover:brightness-110">
                    <ShoppingCart className="mr-2 h-4 w-4" /> {submitting ? "Placing…" : `Buy Now${selectedPkg ? ` — ${selectedPkg.price_bdt}৳` : ""}`}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                {displayPrice != null && (
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl font-bold text-success">{displayPrice}৳</span>
                    {product.sale_price && product.regular_price && (
                      <span className="text-base text-muted-foreground line-through">{product.regular_price}৳</span>
                    )}
                  </div>
                )}
                <div className="flex flex-wrap gap-3">
                  <Button onClick={handleAddRegular} size="lg" className="flex-1 bg-primary text-primary-foreground hover:brightness-110">
                    <ShoppingCart className="mr-2 h-4 w-4" /> Add to cart
                  </Button>
                  <Button onClick={() => { handleAddRegular(); navigate({ to: "/checkout" }); }} size="lg" className="flex-1 bg-yellow-400 text-slate-900 hover:bg-yellow-300">
                    Buy Now
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Description / Reviews */}
        <div className="mt-10 rounded-2xl border border-border bg-card p-6">
          <Tabs defaultValue="desc">
            <TabsList>
              <TabsTrigger value="desc">Description</TabsTrigger>
              <TabsTrigger value="reviews">Reviews</TabsTrigger>
            </TabsList>
            <TabsContent value="desc">
              <div className="prose prose-invert max-w-none whitespace-pre-wrap text-sm text-foreground/90">
                {product.description || "No description provided yet."}
              </div>
            </TabsContent>
            <TabsContent value="reviews">
              <p className="text-sm text-muted-foreground">No reviews yet.</p>
            </TabsContent>
          </Tabs>
        </div>

        {related.length > 0 && (
          <div className="mt-10">
            <h2 className="mb-4 border-b-2 border-primary pb-2 text-xl font-bold text-foreground inline-block">Related products</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {related.map((r) => (
                <Link key={r.id} to="/product/$slug" params={{ slug: r.slug }} className="group rounded-xl border border-border bg-card p-2 hover:border-primary/40">
                  <div className="aspect-[3/4] overflow-hidden rounded-md bg-muted">
                    {r.image_url ? <img src={r.image_url} alt={r.name} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-muted-foreground"><ImageOff className="h-6 w-6" /></div>}
                  </div>
                  <div className="mt-2 line-clamp-1 text-xs font-medium text-foreground">{r.name}</div>
                  {r.regular_price != null && <div className="text-xs font-semibold text-success">{r.sale_price ?? r.regular_price}৳</div>}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
