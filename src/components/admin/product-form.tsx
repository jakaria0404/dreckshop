import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, Image as ImageIcon, Loader2, X, Download, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";


type Variation = {
  id?: string;
  name: string;
  regular_price: string;
  sale_price: string;
  stock_status: "in_stock" | "out_of_stock";
  stock_qty: string;
  icon_url: string;
};

type OptionField = { id?: string; field_name: string; placeholder: string };
type LicenseRow = {
  id?: string;
  license_key: string;
  delivery_limit: string;
  max_activations: string;
  expires_at: string;
};
type Category = { id: string; name: string; slug: string; parent_id: string | null; sort_order: number };

const emptyVar = (): Variation => ({
  name: "",
  regular_price: "",
  sale_price: "",
  stock_status: "in_stock",
  stock_qty: "",
  icon_url: "",
});

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function ProductForm({ productId }: { productId?: string }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(!!productId);
  const [saving, setSaving] = useState(false);

  // basic
  const [name, setName] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [type, setType] = useState<"single" | "variable">("single");
  const [published, setPublished] = useState(true);

  // Top-up provider binding (auto-fetches packages from G2Bulk at checkout)
  const [topupProvider, setTopupProvider] = useState<string>("");
  const [topupGameCode, setTopupGameCode] = useState<string>("");
  const [g2Games, setG2Games] = useState<Array<{ code: string; name: string; image?: string }>>([]);
  const [g2Loading, setG2Loading] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importQuery, setImportQuery] = useState("");

  // Top-up packages (only for variable products bound to g2bulk)
  type Pkg = { id: string; catalogue_name: string; amount_usd: number; base_price_bdt: number; custom_price_bdt: number | null; is_active: boolean; sort_order: number };
  const [pkgs, setPkgs] = useState<Pkg[]>([]);
  const [pkgsLoading, setPkgsLoading] = useState(false);
  const [pkgsSyncing, setPkgsSyncing] = useState(false);
  const [pkgsSaving, setPkgsSaving] = useState(false);

  async function loadPkgs(pid: string) {
    setPkgsLoading(true);
    try {
      const { data } = await supabase
        .from("product_topup_packages")
        .select("id,catalogue_name,amount_usd,base_price_bdt,custom_price_bdt,is_active,sort_order")
        .eq("product_id", pid)
        .order("sort_order");
      setPkgs((data ?? []) as any);
    } finally { setPkgsLoading(false); }
  }
  useEffect(() => { if (productId && topupProvider === "g2bulk") loadPkgs(productId); }, [productId, topupProvider]);

  async function syncPkgs() {
    if (!productId) return toast.error("Save the product first");
    setPkgsSyncing(true);
    try {
      const { syncTopupPackages } = await import("@/lib/g2bulk.functions");
      await (syncTopupPackages as any)({ data: { product_id: productId } });
      await loadPkgs(productId);
      toast.success("Packages synced from G2Bulk");
    } catch (e: any) { toast.error(e?.message ?? "Sync failed"); }
    finally { setPkgsSyncing(false); }
  }

  async function savePkgs() {
    if (!productId) return;
    setPkgsSaving(true);
    try {
      const { saveTopupPackages } = await import("@/lib/g2bulk.functions");
      await (saveTopupPackages as any)({
        data: {
          product_id: productId,
          rows: pkgs.map((p) => ({
            id: p.id,
            custom_price_bdt: p.custom_price_bdt,
            is_active: p.is_active,
            sort_order: p.sort_order,
          })),
        },
      });
      toast.success("Selling prices saved");
    } catch (e: any) { toast.error(e?.message ?? "Save failed"); }
    finally { setPkgsSaving(false); }
  }

  const filteredImport = useMemo(() => {
    const q = importQuery.trim().toLowerCase();
    if (!q) return g2Games;
    return g2Games.filter((g) => g.name.toLowerCase().includes(q) || g.code.toLowerCase().includes(q));
  }, [g2Games, importQuery]);

  async function loadG2GamesIfNeeded() {
    if (g2Games.length || g2Loading) return;
    setG2Loading(true);
    try {
      const { listG2Games } = await import("@/lib/g2bulk.functions");
      const r: any = await (listG2Games as any)();
      if (r?.error) toast.error(r.error);
      setG2Games((r?.games ?? []).map((g: any) => ({ code: g.code, name: g.name, image: g.image })));
    } catch (e: any) { toast.error(e?.message ?? "Failed to load games"); }
    finally { setG2Loading(false); }
  }

  function applyG2Game(g: { code: string; name: string; image?: string }) {
    setName(g.name);
    setSeoSlug(slugify(g.name));
    if (g.image) setImageUrl(g.image);
    setDescription(`Direct in-game recharge for ${g.name}.\n\n• Instant delivery after payment\n• Safe & reliable — official top-up channel\n• Just enter your Player ID and pick a package`);
    setTopupProvider("g2bulk");
    setTopupGameCode(g.code);
    // auto-pick "Top Up" category if it exists
    const topup = categories.find((c) => c.slug === "top-up");
    if (topup) setCategoryId(topup.id);
    setSeoTitle(`${g.name} Top-Up — Instant Delivery | Dreck Shop`);
    setSeoMeta(`Buy ${g.name} top-up at the best price with instant delivery. Safe & official recharge channel.`);
    setImportOpen(false);
    toast.success(`${g.name} loaded — review and click Create product`);
  }





  // categories
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [newCatParent, setNewCatParent] = useState<string | "_root">("_root");

  // single
  const [regularPrice, setRegularPrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [stockStatus, setStockStatus] = useState<"in_stock" | "out_of_stock">("in_stock");
  const [stockQty, setStockQty] = useState("");

  // variable
  const [variations, setVariations] = useState<Variation[]>([emptyVar()]);

  // options
  const [options, setOptions] = useState<OptionField[]>([]);

  // SEO
  const [seoFocus, setSeoFocus] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoSlug, setSeoSlug] = useState("");
  const [seoMeta, setSeoMeta] = useState("");

  // license keys
  const [licenses, setLicenses] = useState<LicenseRow[]>([]);

  // ---- Draft autosave (survives tab switches / accidental nav) ----
  const draftKey = `dreck:product-draft:${productId ?? "new"}`;
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [draftRestoredAt, setDraftRestoredAt] = useState<string | null>(null);

  // Restore draft on mount (only for "new" — for edit we wait until DB load finishes)
  useEffect(() => {
    if (productId) return; // edit mode handled after load
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.name !== undefined) setName(d.name);
        if (d.shortDescription !== undefined) setShortDescription(d.shortDescription);
        if (d.description !== undefined) setDescription(d.description);
        if (d.imageUrl !== undefined) setImageUrl(d.imageUrl);
        if (d.categoryId !== undefined) setCategoryId(d.categoryId);
        if (d.type) setType(d.type);
        if (d.published !== undefined) setPublished(d.published);
        if (d.regularPrice !== undefined) setRegularPrice(d.regularPrice);
        if (d.salePrice !== undefined) setSalePrice(d.salePrice);
        if (d.stockStatus) setStockStatus(d.stockStatus);
        if (d.stockQty !== undefined) setStockQty(d.stockQty);
        if (Array.isArray(d.variations) && d.variations.length) setVariations(d.variations);
        if (Array.isArray(d.options)) setOptions(d.options);
        if (d.seoFocus !== undefined) setSeoFocus(d.seoFocus);
        if (d.seoTitle !== undefined) setSeoTitle(d.seoTitle);
        if (d.seoSlug !== undefined) setSeoSlug(d.seoSlug);
        if (d.seoMeta !== undefined) setSeoMeta(d.seoMeta);
        if (Array.isArray(d.licenses)) setLicenses(d.licenses);
        if (d.topupProvider !== undefined) setTopupProvider(d.topupProvider);
        if (d.topupGameCode !== undefined) setTopupGameCode(d.topupGameCode);
        if (d.savedAt) setDraftRestoredAt(d.savedAt);

      }
    } catch {}
    setDraftHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist on every change (debounced)
  useEffect(() => {
    if (!draftHydrated || loading) return;
    const handle = setTimeout(() => {
      try {
        localStorage.setItem(
          draftKey,
          JSON.stringify({
            name, shortDescription, description, imageUrl, categoryId, type, published,
            regularPrice, salePrice, stockStatus, stockQty,
            variations, options,
            seoFocus, seoTitle, seoSlug, seoMeta,
            licenses,
            topupProvider, topupGameCode,
            savedAt: new Date().toISOString(),
          }),
        );
      } catch {}
    }, 400);
    return () => clearTimeout(handle);
  }, [
    draftHydrated, loading, draftKey,
    name, shortDescription, description, imageUrl, categoryId, type, published,
    regularPrice, salePrice, stockStatus, stockQty,
    variations, options, seoFocus, seoTitle, seoSlug, seoMeta, licenses,
    topupProvider, topupGameCode,
  ]);


  // Mark edit-mode hydrated once DB load completes
  useEffect(() => {
    if (productId && !loading) setDraftHydrated(true);
  }, [productId, loading]);

  function clearDraft() {
    try { localStorage.removeItem(draftKey); } catch {}
    setDraftRestoredAt(null);
  }

  async function loadCategories() {
    const { data } = await supabase
      .from("categories")
      .select("id,name,slug,parent_id,sort_order")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });
    setCategories((data ?? []) as Category[]);
  }

  function categoryOptions() {
    const children: Record<string, Category[]> = { root: [] };
    for (const category of categories) {
      const key = category.parent_id ?? "root";
      (children[key] ||= []).push(category);
    }
    for (const key of Object.keys(children)) {
      children[key].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0) || a.name.localeCompare(b.name));
    }

    const ordered: Array<Category & { depth: number }> = [];
    const walk = (parentId: string, depth: number) => {
      for (const category of children[parentId] ?? []) {
        ordered.push({ ...category, depth });
        walk(category.id, depth + 1);
      }
    };
    walk("root", 0);
    return ordered;
  }

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (!productId) return;
    (async () => {
      const { data: p } = await supabase.from("products").select("*").eq("id", productId).maybeSingle();
      if (p) {
        setName(p.name);
        setShortDescription((p as any).short_description ?? "");
        setDescription(p.description ?? "");
        setImageUrl(p.image_url ?? "");
        setCategoryId(p.category_id);
        setType((p.type as any) ?? "single");
        setRegularPrice(p.regular_price?.toString() ?? "");
        setSalePrice(p.sale_price?.toString() ?? "");
        setStockStatus((p.stock_status as any) ?? "in_stock");
        setStockQty(p.stock_qty?.toString() ?? "");
        setSeoSlug(p.slug ?? "");
        setPublished((p.status ?? "draft") === "published");
        setTopupProvider((p as any).topup_provider ?? "");
        setTopupGameCode((p as any).topup_game_code ?? "");
      }


      const [v, o, s, l] = await Promise.all([
        supabase.from("product_variations").select("*").eq("product_id", productId).order("sort_order"),
        supabase.from("product_options").select("*").eq("product_id", productId).order("sort_order"),
        supabase.from("product_seo").select("*").eq("product_id", productId).maybeSingle(),
        supabase.from("license_keys").select("*").eq("product_id", productId).order("created_at"),
      ]);
      setVariations(
        (v.data ?? []).map((x: any) => ({
          id: x.id,
          name: x.name,
          regular_price: String(x.regular_price ?? ""),
          sale_price: x.sale_price?.toString() ?? "",
          stock_status: x.stock_status,
          stock_qty: x.stock_qty?.toString() ?? "",
          icon_url: x.icon_url ?? "",
        })),
      );
      if ((v.data?.length ?? 0) === 0) setVariations([emptyVar()]);
      setOptions(
        (o.data ?? []).map((x: any) => ({
          id: x.id,
          field_name: x.field_name,
          placeholder: x.placeholder ?? "",
        })),
      );
      if (s.data) {
        setSeoFocus(s.data.focus_keyphrase ?? "");
        setSeoTitle(s.data.seo_title ?? "");
        setSeoSlug(s.data.slug ?? "");
        setSeoMeta(s.data.meta_description ?? "");
      }
      setLicenses(
        (l.data ?? []).map((x: any) => ({
          id: x.id,
          license_key: x.license_key,
          delivery_limit: x.delivery_limit?.toString() ?? "",
          max_activations: x.max_activations?.toString() ?? "",
          expires_at: x.expires_at ? x.expires_at.slice(0, 10) : "",
        })),
      );
      setLoading(false);
    })();
  }, [productId]);

  async function addCategory() {
    const n = newCatName.trim();
    if (!n) return;
    const slug = slugify(n);
    const parentId = newCatParent === "_root" ? null : newCatParent;
    const siblings = categories.filter((category) => category.parent_id === parentId);
    const sortOrder = (siblings.at(-1)?.sort_order ?? 0) + 10;
    const { data, error } = await supabase
      .from("categories")
      .insert({
        name: n,
        slug,
        parent_id: parentId,
        sort_order: sortOrder,
      })
      .select("id")
      .single();
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Category added");
    setCategoryId(data.id);
    setNewCatName("");
    setNewCatParent("_root");
    loadCategories();
  }

  function updateVar(idx: number, patch: Partial<Variation>) {
    setVariations((arr) => arr.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return toast.error("Product name is required");
    setSaving(true);
    try {
      const slug = (seoSlug || slugify(name)).slice(0, 200);
      const payload: any = {
        name: name.trim(),
        short_description: shortDescription || null,
        description,
        image_url: imageUrl || null,
        category_id: categoryId,
        type,
        slug,
        status: published ? "published" : "draft",
        stock_status: type === "single" ? stockStatus : "in_stock",
        stock_qty: type === "single" && stockQty ? Number(stockQty) : null,
        regular_price: type === "single" && regularPrice ? Number(regularPrice) : null,
        sale_price: type === "single" && salePrice ? Number(salePrice) : null,
        topup_provider: topupProvider ? topupProvider : null,
        topup_game_code: topupProvider && topupGameCode ? topupGameCode : null,
      };


      let pid = productId;
      if (pid) {
        const { error } = await supabase.from("products").update(payload).eq("id", pid);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("products").insert(payload).select("id").single();
        if (error) throw error;
        pid = data.id;
      }

      // variations
      if (type === "variable") {
        await supabase.from("product_variations").delete().eq("product_id", pid!);
        const rows = variations
          .filter((v) => v.name.trim())
          .map((v, i) => ({
            product_id: pid!,
            name: v.name.trim(),
            regular_price: Number(v.regular_price || 0),
            sale_price: v.sale_price ? Number(v.sale_price) : null,
            stock_status: v.stock_status,
            stock_qty: v.stock_qty ? Number(v.stock_qty) : null,
            icon_url: v.icon_url || null,
            sort_order: i,
          }));
        if (rows.length) await supabase.from("product_variations").insert(rows);
      }

      // options
      await supabase.from("product_options").delete().eq("product_id", pid!);
      const opts = options
        .filter((o) => o.field_name.trim())
        .map((o, i) => ({
          product_id: pid!,
          field_name: o.field_name.trim(),
          placeholder: o.placeholder || null,
          sort_order: i,
        }));
      if (opts.length) await supabase.from("product_options").insert(opts);

      // SEO
      await supabase.from("product_seo").upsert({
        product_id: pid!,
        focus_keyphrase: seoFocus || null,
        seo_title: seoTitle || null,
        slug: slug,
        meta_description: seoMeta || null,
      });

      // license keys
      await supabase.from("license_keys").delete().eq("product_id", pid!).is("used_at", null);
      const lics = licenses
        .filter((l) => l.license_key.trim())
        .map((l) => ({
          product_id: pid!,
          license_key: l.license_key.trim(),
          delivery_limit: l.delivery_limit ? Number(l.delivery_limit) : null,
          max_activations: l.max_activations ? Number(l.max_activations) : null,
          expires_at: l.expires_at ? new Date(l.expires_at).toISOString() : null,
        }));
      if (lics.length) await supabase.from("license_keys").insert(lics);

      toast.success("Product saved");
      clearDraft();
      navigate({ to: "/dreck-admin/products" });
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-yellow-400" />
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      {draftRestoredAt && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm text-emerald-200">
          <span>
            ✓ Draft restored from {new Date(draftRestoredAt).toLocaleString()} — your changes are auto-saved in this browser.
          </span>
          <button
            type="button"
            onClick={() => {
              clearDraft();
              window.location.reload();
            }}
            className="rounded-md border border-emerald-400/40 px-3 py-1 text-xs font-medium hover:bg-emerald-400/10"
          >
            Discard draft
          </button>
        </div>
      )}
      {/* Published toggle + actions — moved to top */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-900 p-4">
        <label className="flex items-center gap-3 text-sm text-slate-200">
          <Switch checked={published} onCheckedChange={setPublished} />
          {published ? (
            <span><span className="font-semibold text-emerald-400">Published</span> — visible on the storefront and inside its category.</span>
          ) : (
            <span><span className="font-semibold text-amber-400">Draft</span> — saved but hidden from customers.</span>
          )}
        </label>
        <div className="flex flex-wrap items-center gap-3">
          {!productId && (
            <Button
              type="button"
              variant="outline"
              className="border-yellow-400/40 bg-yellow-400/10 text-yellow-200 hover:bg-yellow-400/20"
              onClick={() => { setImportOpen(true); void loadG2GamesIfNeeded(); }}
            >
              <Download className="mr-2 h-4 w-4" /> Import from G2Bulk API
            </Button>
          )}
          <span className="hidden text-xs text-slate-500 sm:inline">Auto-saved in this browser</span>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (confirm("Discard unsaved changes?")) {
                clearDraft();
                navigate({ to: "/dreck-admin/products" });
              }
            }}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving} className="bg-yellow-400 text-slate-900 hover:bg-yellow-300">
            {saving ? "Saving…" : productId ? "Save changes" : "Create product"}
          </Button>
        </div>
      </div>

      {/* G2Bulk import dialog */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-2xl border-white/10 bg-slate-900 text-white">
          <DialogHeader>
            <DialogTitle className="text-white">Import a game from G2Bulk</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-slate-400">
            Pick a game — name, image, description, category, and API binding will be auto-filled into the form. You can edit anything before saving.
          </p>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              value={importQuery}
              onChange={(e) => setImportQuery(e.target.value)}
              placeholder="Search by game name or code…"
              className="border-white/10 bg-slate-950 pl-9 text-white"
            />
          </div>
          <div className="max-h-[420px] overflow-y-auto rounded-lg border border-white/10">
            {g2Loading ? (
              <div className="flex justify-center p-10"><Loader2 className="h-5 w-5 animate-spin text-yellow-400" /></div>
            ) : filteredImport.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">No games match.</div>
            ) : (
              <ul className="divide-y divide-white/5">
                {filteredImport.slice(0, 200).map((g) => (
                  <li key={g.code}>
                    <button
                      type="button"
                      onClick={() => applyG2Game(g)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-white/5"
                    >
                      {g.image ? <img src={g.image} alt="" className="h-9 w-9 rounded object-cover" /> : <div className="h-9 w-9 rounded bg-slate-800" />}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm text-white">{g.name}</div>
                        <div className="truncate font-mono text-[11px] text-slate-500">{g.code}</div>
                      </div>
                      <span className="text-xs text-yellow-300">Use →</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {filteredImport.length > 200 && (
            <p className="text-[11px] text-slate-500">Showing first 200 — refine search to narrow down.</p>
          )}
        </DialogContent>
      </Dialog>

      {/* Top row: image + name */}
      <div className="grid gap-6 rounded-xl border border-white/10 bg-slate-900 p-6 md:grid-cols-[180px_1fr]">
        <div>
          <Label className="text-slate-300">Product image</Label>
          <div className="mt-2 grid h-40 w-40 place-items-center rounded-lg border border-dashed border-white/15 bg-slate-950">
            {imageUrl ? (
              <img src={imageUrl} alt="" className="h-full w-full rounded-lg object-cover" />
            ) : (
              <ImageIcon className="h-8 w-8 text-slate-600" />
            )}
          </div>
          <Input
            placeholder="Image URL"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="mt-2 bg-slate-800 border-slate-700 text-white text-xs"
          />
        </div>
        <div>
          <Label className="text-slate-300">Product name</Label>
          <Input
            value={name}
            required
            onChange={(e) => setName(e.target.value)}
            className="bg-slate-800 border-slate-700 text-white text-lg"
            placeholder="Enter product name"
          />
        </div>
      </div>

      {/* Description + Category */}
      <div className="grid gap-6 rounded-xl border border-white/10 bg-slate-900 p-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <Label className="text-slate-300">Short description (one-liner shown under the title)</Label>
            <Textarea
              rows={2}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className="bg-slate-800 border-slate-700 text-white"
              placeholder="e.g. Instant Valorant Points top-up — safe & official channel"
            />
          </div>
          <div>
            <Label className="text-slate-300">Long product description</Label>
            <Textarea
              rows={8}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-slate-800 border-slate-700 text-white"
              placeholder="Description"
            />
          </div>
        </div>
        <div>
          <Label className="text-slate-300">Category</Label>
          <Select value={categoryId ?? "_none"} onValueChange={(v) => setCategoryId(v === "_none" ? null : v)}>
            <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_none">— None —</SelectItem>
              {categoryOptions().map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.depth > 0 ? `${"— ".repeat(c.depth)}${c.name}` : c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="mt-4 rounded-lg border border-white/10 bg-slate-950 p-3">
            <p className="mb-2 text-xs text-slate-400">+ Add new category (or subcategory under a parent)</p>
            <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <Input
                placeholder="New category name"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="bg-slate-800 border-slate-700 text-white"
              />
              <Select value={newCatParent} onValueChange={(v) => setNewCatParent(v as any)}>
                <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                  <SelectValue placeholder="Parent (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_root">No parent (top-level)</SelectItem>
                  {categoryOptions().map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.depth > 0 ? `${"— ".repeat(c.depth)}${c.name}` : c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" onClick={addCategory} className="bg-yellow-400 text-slate-900 hover:bg-yellow-300">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Product details */}
      <div className="rounded-xl border border-white/10 bg-slate-900 p-6">
        <h3 className="mb-4 text-lg font-semibold text-white">Product details</h3>
        <div className="mb-6 flex gap-3">
          {(["single", "variable"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                type === t
                  ? "border-yellow-400 bg-yellow-400/10 text-yellow-300"
                  : "border-white/10 bg-slate-800 text-slate-300 hover:border-white/20"
              }`}
            >
              <span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${type === t ? "bg-yellow-400" : "bg-slate-600"}`} />
              {t === "single" ? "Single product" : "Variable product"}
            </button>
          ))}
        </div>

        {type === "single" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="text-slate-300">Regular price (৳)</Label>
              <Input value={regularPrice} onChange={(e) => setRegularPrice(e.target.value)} type="number" className="bg-slate-800 border-slate-700 text-white" />
            </div>
            <div>
              <Label className="text-slate-300">Sale price (৳)</Label>
              <Input value={salePrice} onChange={(e) => setSalePrice(e.target.value)} type="number" className="bg-slate-800 border-slate-700 text-white" />
            </div>
            <div className="sm:col-span-2 flex items-center gap-6">
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input type="radio" name="ss" checked={stockStatus === "in_stock"} onChange={() => setStockStatus("in_stock")} /> In stock
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input type="radio" name="ss" checked={stockStatus === "out_of_stock"} onChange={() => setStockStatus("out_of_stock")} /> Out of stock
              </label>
            </div>
            <div className="sm:col-span-2">
              <Label className="text-slate-300">Quantity in stock (optional · empty = unlimited)</Label>
              <Input value={stockQty} onChange={(e) => setStockQty(e.target.value)} type="number" className="bg-slate-800 border-slate-700 text-white" />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {variations.map((v, idx) => (
              <div key={idx} className="rounded-lg border border-white/10 bg-slate-950 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-yellow-300">Variation #{idx + 1}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-400 hover:bg-red-500/10"
                    onClick={() => setVariations((a) => a.filter((_, i) => i !== idx))}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="grid gap-3 lg:grid-cols-[2fr_1fr_1fr_140px]">
                  <div>
                    <Label className="text-xs text-slate-400">Variation name</Label>
                    <Input value={v.name} onChange={(e) => updateVar(idx, { name: e.target.value })} className="bg-slate-800 border-slate-700 text-white" />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-400">Regular ৳</Label>
                    <Input type="number" value={v.regular_price} onChange={(e) => updateVar(idx, { regular_price: e.target.value })} className="bg-slate-800 border-slate-700 text-white" />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-400">Sale ৳</Label>
                    <Input type="number" value={v.sale_price} onChange={(e) => updateVar(idx, { sale_price: e.target.value })} className="bg-slate-800 border-slate-700 text-white" />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-400">Icon URL</Label>
                    <Input value={v.icon_url} onChange={(e) => updateVar(idx, { icon_url: e.target.value })} placeholder="https://…" className="bg-slate-800 border-slate-700 text-white" />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <input type="radio" name={`vss-${idx}`} checked={v.stock_status === "in_stock"} onChange={() => updateVar(idx, { stock_status: "in_stock" })} /> In stock
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <input type="radio" name={`vss-${idx}`} checked={v.stock_status === "out_of_stock"} onChange={() => updateVar(idx, { stock_status: "out_of_stock" })} /> Out of stock
                  </label>
                  <div className="flex items-center gap-2">
                    <Label className="text-xs text-slate-400">Qty (optional)</Label>
                    <Input
                      type="number"
                      value={v.stock_qty}
                      onChange={(e) => updateVar(idx, { stock_qty: e.target.value })}
                      className="h-8 w-24 bg-slate-800 border-slate-700 text-white"
                    />
                  </div>
                </div>
              </div>
            ))}
            <Button type="button" variant="outline" onClick={() => setVariations((a) => [...a, emptyVar()])}>
              <Plus className="mr-2 h-4 w-4" /> Add variation
            </Button>
          </div>
        )}
      </div>

      {/* Top-Up Provider binding */}
      <div className="rounded-xl border border-white/10 bg-slate-900 p-6">
        <h3 className="mb-1 text-lg font-semibold text-white">Top-Up Provider (optional)</h3>
        <p className="mb-4 text-xs text-slate-400">
          Connect this product to an external recharge API. When set, customers see live denominations and a Player-ID field on the product page, and orders are dispatched automatically.
        </p>
        <div className="grid gap-4 sm:grid-cols-[200px_1fr_auto]">
          <div>
            <Label className="text-slate-300">Provider</Label>
            <Select value={topupProvider || "_none"} onValueChange={(v) => { setTopupProvider(v === "_none" ? "" : v); if (v === "_none") setTopupGameCode(""); }}>
              <SelectTrigger className="bg-slate-800 border-slate-700 text-white"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="_none">— None (manual product) —</SelectItem>
                <SelectItem value="g2bulk">G2Bulk (Game Top-Up)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {topupProvider === "g2bulk" && (
            <>
              <div>
                <Label className="text-slate-300">G2Bulk Game</Label>
                <Select value={topupGameCode || "_none"} onValueChange={(v) => setTopupGameCode(v === "_none" ? "" : v)}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue placeholder={g2Loading ? "Loading…" : g2Games.length ? "Pick a game" : "Click Load games"} />
                  </SelectTrigger>
                  <SelectContent className="max-h-[400px]">
                    <SelectItem value="_none">— Not bound —</SelectItem>
                    {g2Games.map((g) => (
                      <SelectItem key={g.code} value={g.code}>{g.name} <span className="text-xs text-slate-500">({g.code})</span></SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="self-end">
                <Button
                  type="button"
                  variant="outline"
                  disabled={g2Loading}
                  onClick={async () => {
                    setG2Loading(true);
                    try {
                      const { listG2Games } = await import("@/lib/g2bulk.functions");
                      const r: any = await (listG2Games as any)();
                      if (r?.error) toast.error(r.error);
                      setG2Games((r?.games ?? []).map((g: any) => ({ code: g.code, name: g.name, image: g.image })));
                    } catch (e: any) { toast.error(e?.message ?? "Failed"); }
                    finally { setG2Loading(false); }
                  }}
                >
                  {g2Loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Load games"}
                </Button>
              </div>
            </>
          )}
        </div>
        {topupProvider === "g2bulk" && topupGameCode && (
          <p className="mt-3 text-xs text-emerald-300">
            ✓ Bound to <strong>{topupGameCode}</strong> — manage per-package selling prices below. Package names &amp; USD amounts are locked and stay in sync with G2Bulk.
          </p>
        )}
      </div>

      {/* Top-Up Packages & Pricing */}
      {topupProvider === "g2bulk" && (
        <div className="rounded-xl border border-white/10 bg-slate-900 p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-white">Top-Up Packages &amp; Pricing</h3>
              <p className="text-xs text-slate-400">
                Package name &amp; USD come from G2Bulk (locked). <span className="text-slate-300">Base BDT</span> is your cost. Set <span className="text-sky-300">Your Selling Price</span> — that's what the customer pays.
              </p>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" disabled={!productId || pkgsSyncing} onClick={syncPkgs}>
                {pkgsSyncing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                Sync from G2Bulk
              </Button>
              <Button type="button" disabled={!productId || pkgs.length === 0 || pkgsSaving} onClick={savePkgs} className="bg-yellow-400 text-slate-900 hover:bg-yellow-300">
                {pkgsSaving ? "Saving…" : "Save prices"}
              </Button>
            </div>
          </div>

          {!productId ? (
            <p className="rounded-lg border border-dashed border-white/10 bg-slate-950 p-4 text-xs text-slate-400">Save the product once, then come back here to sync &amp; edit selling prices.</p>
          ) : pkgsLoading ? (
            <div className="flex justify-center p-6"><Loader2 className="h-5 w-5 animate-spin text-yellow-400" /></div>
          ) : pkgs.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/10 bg-slate-950 p-4 text-xs text-slate-400">No packages yet. Click <strong>Sync from G2Bulk</strong> to import.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-white/10">
              <table className="w-full text-sm">
                <thead className="border-b border-white/10 bg-slate-950 text-left text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Package</th>
                    <th className="px-3 py-2 text-right">USD (G2Bulk)</th>
                    <th className="px-3 py-2 text-right">Base BDT (cost)</th>
                    <th className="px-3 py-2 text-right">Your Selling Price ৳</th>
                    <th className="px-3 py-2 text-center">Active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {pkgs.map((p, i) => (
                    <tr key={p.id}>
                      <td className="px-3 py-2 font-medium text-white">{p.catalogue_name}</td>
                      <td className="px-3 py-2 text-right font-mono text-xs text-slate-400">${Number(p.amount_usd).toFixed(3)}</td>
                      <td className="px-3 py-2 text-right text-xs text-slate-300">৳{p.base_price_bdt}</td>
                      <td className="px-3 py-2 text-right">
                        <Input
                          type="number"
                          value={p.custom_price_bdt ?? ""}
                          placeholder={String(p.base_price_bdt)}
                          onChange={(e) => {
                            const v = e.target.value === "" ? null : Number(e.target.value);
                            setPkgs((arr) => arr.map((x, idx) => idx === i ? { ...x, custom_price_bdt: v } : x));
                          }}
                          className="ml-auto h-8 w-28 border-sky-400/40 bg-slate-950 text-right text-sky-200"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <Switch checked={p.is_active} onCheckedChange={(v) => setPkgs((arr) => arr.map((x, idx) => idx === i ? { ...x, is_active: v } : x))} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Product options */}


      <div className="rounded-xl border border-white/10 bg-slate-900 p-6">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Product options</h3>
          <Button type="button" variant="outline" size="sm" onClick={() => setOptions((o) => [...o, { field_name: "", placeholder: "" }])}>
            <Plus className="mr-1 h-4 w-4" /> Add field
          </Button>
        </div>
        <p className="mb-4 text-xs text-slate-400">
          Extra inputs you collect from the customer (e.g. Game UID, Email). Optional.
        </p>
        <div className="space-y-3">
          {options.length === 0 && <p className="text-xs text-slate-500">No extra fields.</p>}
          {options.map((o, idx) => (
            <div key={idx} className="grid gap-3 rounded-lg border border-white/10 bg-slate-950 p-3 sm:grid-cols-[1fr_1fr_auto]">
              <div>
                <Label className="text-xs text-slate-400">Name (label shown to customer)</Label>
                <Input
                  value={o.field_name}
                  onChange={(e) => setOptions((arr) => arr.map((x, i) => (i === idx ? { ...x, field_name: e.target.value } : x)))}
                  className="bg-slate-800 border-slate-700 text-white"
                  placeholder="e.g. Game UID"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-400">Placeholder (light text inside box)</Label>
                <Input
                  value={o.placeholder}
                  onChange={(e) => setOptions((arr) => arr.map((x, i) => (i === idx ? { ...x, placeholder: e.target.value } : x)))}
                  className="bg-slate-800 border-slate-700 text-white"
                  placeholder="e.g. Enter your in-game ID"
                />
              </div>
              <Button type="button" variant="ghost" className="self-end text-red-400 hover:bg-red-500/10" onClick={() => setOptions((arr) => arr.filter((_, i) => i !== idx))}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* SEO */}
      <div className="rounded-xl border border-white/10 bg-slate-900 p-6">
        <h3 className="mb-2 text-lg font-semibold text-white">Product SEO</h3>
        <p className="mb-4 text-xs text-slate-400">
          SEO helps Google and other search engines show this product when people search for it. Pick a focus keyphrase
          (the main word people search), write a short SEO title and meta description, and a clean slug (URL).
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label className="text-slate-300">Focus keyphrase</Label>
            <Input value={seoFocus} onChange={(e) => setSeoFocus(e.target.value)} className="bg-slate-800 border-slate-700 text-white" />
          </div>
          <div>
            <Label className="text-slate-300">SEO title</Label>
            <Input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className="bg-slate-800 border-slate-700 text-white" />
          </div>
          <div>
            <Label className="text-slate-300">Slug (URL path)</Label>
            <Input value={seoSlug} onChange={(e) => setSeoSlug(e.target.value)} placeholder="auto from name" className="bg-slate-800 border-slate-700 text-white" />
          </div>
          <div className="sm:col-span-2">
            <Label className="text-slate-300">Meta description</Label>
            <Textarea rows={3} value={seoMeta} onChange={(e) => setSeoMeta(e.target.value)} className="bg-slate-800 border-slate-700 text-white" />
          </div>
        </div>
      </div>

      {/* License keys */}
      <div className="rounded-xl border border-white/10 bg-slate-900 p-6">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Product keys / License keys</h3>
          <Button type="button" variant="outline" size="sm" onClick={() => setLicenses((l) => [...l, { license_key: "", delivery_limit: "", max_activations: "", expires_at: "" }])}>
            <Plus className="mr-1 h-4 w-4" /> Add key
          </Button>
        </div>
        <p className="mb-4 text-xs text-slate-400">Optional. Keys are auto-delivered to customers after purchase.</p>
        <div className="space-y-3">
          {licenses.map((l, idx) => (
            <div key={idx} className="grid gap-3 rounded-lg border border-white/10 bg-slate-950 p-3 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
              <div>
                <Label className="text-xs text-slate-400">License Key</Label>
                <Input
                  value={l.license_key}
                  onChange={(e) => setLicenses((a) => a.map((x, i) => (i === idx ? { ...x, license_key: e.target.value } : x)))}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-400"># Times to deliver</Label>
                <Input
                  type="number"
                  value={l.delivery_limit}
                  onChange={(e) => setLicenses((a) => a.map((x, i) => (i === idx ? { ...x, delivery_limit: e.target.value } : x)))}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-400">Max activations</Label>
                <Input
                  type="number"
                  value={l.max_activations}
                  onChange={(e) => setLicenses((a) => a.map((x, i) => (i === idx ? { ...x, max_activations: e.target.value } : x)))}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-400">Expires (blank = lifetime)</Label>
                <Input
                  type="date"
                  value={l.expires_at}
                  onChange={(e) => setLicenses((a) => a.map((x, i) => (i === idx ? { ...x, expires_at: e.target.value } : x)))}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <Button type="button" variant="ghost" className="self-end text-red-400 hover:bg-red-500/10" onClick={() => setLicenses((a) => a.filter((_, i) => i !== idx))}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>


    </form>
  );
}
