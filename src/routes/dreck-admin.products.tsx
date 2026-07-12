import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Pencil, Trash2, Loader2, FolderInput, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/dreck-admin/products")({ component: Page });

type Row = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  type: string;
  status: string;
  regular_price: number | null;
  sale_price: number | null;
  sales_count: number;
  category_id: string | null;
};

type Cat = { id: string; name: string; parent_id: string | null };

function Page() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (path !== "/dreck-admin/products") return <Outlet />;
  return <ProductList />;
}

function ProductList() {
  const [rows, setRows] = useState<Row[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [q, setQ] = useState("");
  const [filterCat, setFilterCat] = useState<string>("_all");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkCat, setBulkCat] = useState<string>("");
  const [bulkBusy, setBulkBusy] = useState(false);

  async function load() {
    setLoading(true);
    let query = supabase
      .from("products")
      .select("id,name,slug,image_url,type,status,regular_price,sale_price,sales_count,category_id")
      .order("created_at", { ascending: false });
    if (q.trim()) query = query.ilike("name", `%${q.trim()}%`);
    if (filterCat !== "_all") {
      query = filterCat === "_none" ? query.is("category_id", null) : query.eq("category_id", filterCat);
    }
    const { data, error } = await query;
    if (error) toast.error(error.message);
    setRows((data ?? []) as Row[]);
    setSelected(new Set());
    setLoading(false);
  }

  async function loadCats() {
    const { data } = await supabase.from("categories").select("id,name,parent_id").order("name");
    setCats((data ?? []) as Cat[]);
  }

  useEffect(() => {
    loadCats();
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterCat]);

  const catName = useMemo(() => {
    const m = new Map(cats.map((c) => [c.id, c.name]));
    return (id: string | null) => (id ? m.get(id) ?? "—" : "—");
  }, [cats]);

  function toggle(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  function toggleAll() {
    setSelected((s) => (s.size === rows.length ? new Set() : new Set(rows.map((r) => r.id))));
  }

  async function del(id: string, name: string) {
    if (!confirm(`Delete "${name}"?`)) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Deleted");
      load();
    }
  }

  async function bulkMove() {
    if (selected.size === 0 || !bulkCat) return;
    setBulkBusy(true);
    const newCat = bulkCat === "_none" ? null : bulkCat;
    const { error } = await supabase
      .from("products")
      .update({ category_id: newCat })
      .in("id", Array.from(selected));
    setBulkBusy(false);
    if (error) return toast.error(error.message);
    toast.success(`${selected.size} product${selected.size === 1 ? "" : "s"} moved to ${newCat ? catName(newCat) : "no category"}`);
    setBulkCat("");
    load();
  }

  async function bulkDelete() {
    if (selected.size === 0) return;
    if (!confirm(`Delete ${selected.size} product${selected.size === 1 ? "" : "s"}? This cannot be undone.`)) return;
    setBulkBusy(true);
    const { error } = await supabase.from("products").delete().in("id", Array.from(selected));
    setBulkBusy(false);
    if (error) return toast.error(error.message);
    toast.success(`${selected.size} deleted`);
    load();
  }

  return (
    <div>
      <PageHeader
        title="All products"
        description="Search, filter by category, and move many products at once."
        actions={
          <Link to="/dreck-admin/products/new">
            <Button className="bg-yellow-400 text-slate-900 hover:bg-yellow-300">
              <Plus className="mr-1 h-4 w-4" /> Add new product
            </Button>
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
            placeholder="Search products by name…"
            className="border-white/10 bg-slate-900 pl-9 text-white"
          />
        </div>
        <Button variant="outline" onClick={load}>Search</Button>

        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-slate-400">Filter:</span>
          <Select value={filterCat} onValueChange={setFilterCat}>
            <SelectTrigger className="h-9 w-[220px] border-white/10 bg-slate-900 text-sm text-slate-200">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-white/10 bg-slate-900 text-slate-200">
              <SelectItem value="_all">All categories</SelectItem>
              <SelectItem value="_none">— Uncategorised —</SelectItem>
              {cats.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.parent_id ? "↳ " : ""}{c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {selected.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-yellow-400/30 bg-yellow-400/5 px-4 py-3">
          <FolderInput className="h-4 w-4 text-yellow-300" />
          <span className="text-sm text-yellow-100">
            <strong>{selected.size}</strong> selected — move to category:
          </span>
          <Select value={bulkCat} onValueChange={setBulkCat}>
            <SelectTrigger className="h-9 w-[240px] border-white/10 bg-slate-950 text-sm text-white">
              <SelectValue placeholder="Pick a category…" />
            </SelectTrigger>
            <SelectContent className="border-white/10 bg-slate-900 text-slate-200">
              <SelectItem value="_none">— Remove category —</SelectItem>
              {cats.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.parent_id ? "↳ " : ""}{c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            disabled={!bulkCat || bulkBusy}
            onClick={bulkMove}
            className="bg-yellow-400 text-slate-900 hover:bg-yellow-300"
          >
            {bulkBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Move"}
          </Button>
          <Button size="sm" variant="ghost" className="text-red-400 hover:bg-red-500/10" disabled={bulkBusy} onClick={bulkDelete}>
            <Trash2 className="mr-1 h-4 w-4" /> Delete
          </Button>
          <Button size="sm" variant="ghost" className="ml-auto text-slate-300" onClick={() => setSelected(new Set())}>
            <X className="mr-1 h-3 w-3" /> Clear
          </Button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-white/10 bg-slate-900">
        {loading ? (
          <div className="flex justify-center p-10"><Loader2 className="h-5 w-5 animate-spin text-yellow-400" /></div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">No products found.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-white/10 text-left text-xs uppercase text-slate-400">
              <tr>
                <th className="w-10 px-4 py-3">
                  <Checkbox
                    checked={selected.size === rows.length && rows.length > 0}
                    onCheckedChange={toggleAll}
                    aria-label="Select all"
                  />
                </th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Sales</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((r) => (
                <tr key={r.id} className={`hover:bg-white/[0.02] ${selected.has(r.id) ? "bg-yellow-400/[0.04]" : ""}`}>
                  <td className="px-4 py-3">
                    <Checkbox checked={selected.has(r.id)} onCheckedChange={() => toggle(r.id)} aria-label={`Select ${r.name}`} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-slate-800">
                        {r.image_url && <img src={r.image_url} alt="" className="h-full w-full object-cover" />}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-medium text-white">{r.name}</div>
                        <div className="truncate text-xs text-slate-500">/{r.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{catName(r.category_id)}</td>
                  <td className="px-4 py-3 capitalize text-slate-300">{r.type}</td>
                  <td className="px-4 py-3 text-slate-200">
                    {r.sale_price ? <><span className="text-yellow-300">{r.sale_price}৳</span> <span className="text-xs text-slate-500 line-through">{r.regular_price}৳</span></> : r.regular_price ? `${r.regular_price}৳` : "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-300">{r.sales_count}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${r.status === "published" ? "bg-emerald-500/15 text-emerald-300" : "bg-slate-700 text-slate-300"}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Link to="/dreck-admin/products/$id/edit" params={{ id: r.id }}>
                        <Button size="sm" variant="ghost" className="text-slate-300 hover:text-white"><Pencil className="h-4 w-4" /></Button>
                      </Link>
                      <Button size="sm" variant="ghost" className="text-red-400 hover:bg-red-500/10" onClick={() => del(r.id, r.name)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
