import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, Wand2, Trash2, Pencil, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/dreck-admin/coupons")({ component: Page });

type Coupon = {
  id: string;
  code: string;
  discount_type: string;
  discount_amount: number;
  min_purchase: number | null;
  usage_limit: number | null;
  used_count: number;
  expires_at: string | null;
  product_ids: string[] | null;
  active: boolean;
};

function genCode() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 8 }, () => a[Math.floor(Math.random() * a.length)]).join("");
}

function Page() {
  const [rows, setRows] = useState<Coupon[]>([]);
  const [products, setProducts] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);

  // form state
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"fixed" | "percent">("fixed");
  const [amount, setAmount] = useState("");
  const [minPurchase, setMinPurchase] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [expires, setExpires] = useState("");
  const [productLinks, setProductLinks] = useState("");

  async function load() {
    setLoading(true);
    const [c, p] = await Promise.all([
      supabase.from("coupons").select("*").order("created_at", { ascending: false }),
      supabase.from("products").select("id,name,slug").order("name"),
    ]);
    setRows((c.data ?? []) as Coupon[]);
    setProducts((p.data ?? []) as any);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function openNew() {
    setEditing(null);
    setCode("");
    setDiscountType("fixed");
    setAmount("");
    setMinPurchase("");
    setUsageLimit("");
    setExpires("");
    setProductLinks("");
    setOpen(true);
  }

  function openEdit(c: Coupon) {
    setEditing(c);
    setCode(c.code);
    setDiscountType(c.discount_type as any);
    setAmount(String(c.discount_amount));
    setMinPurchase(c.min_purchase?.toString() ?? "");
    setUsageLimit(c.usage_limit?.toString() ?? "");
    setExpires(c.expires_at ? c.expires_at.slice(0, 10) : "");
    setProductLinks((c.product_ids ?? []).join(","));
    setOpen(true);
  }

  async function save() {
    if (!code.trim() || !amount) return toast.error("Code and amount are required");
    const payload: any = {
      code: code.trim().toUpperCase(),
      discount_type: discountType,
      discount_amount: Number(amount),
      min_purchase: minPurchase ? Number(minPurchase) : null,
      usage_limit: usageLimit ? Number(usageLimit) : null,
      expires_at: expires ? new Date(expires).toISOString() : null,
      product_ids: productLinks.trim() ? productLinks.split(",").map((s) => s.trim()).filter(Boolean) : null,
    };
    const r = editing
      ? await supabase.from("coupons").update(payload).eq("id", editing.id)
      : await supabase.from("coupons").insert(payload);
    if (r.error) return toast.error(r.error.message);
    toast.success("Coupon saved");
    setOpen(false);
    load();
  }

  async function del(id: string) {
    if (!confirm("Delete this coupon?")) return;
    await supabase.from("coupons").delete().eq("id", id);
    load();
  }

  return (
    <div>
      <PageHeader
        title="Coupons"
        description="Create and manage discount codes for your customers."
        actions={
          <Button onClick={openNew} className="bg-yellow-400 text-slate-900 hover:bg-yellow-300">
            <Plus className="mr-1 h-4 w-4" /> Add new
          </Button>
        }
      />

      <div className="overflow-hidden rounded-xl border border-white/10 bg-slate-900">
        {loading ? (
          <div className="flex justify-center p-10"><Loader2 className="h-5 w-5 animate-spin text-yellow-400" /></div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">No coupons yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-white/10 text-left text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Usage / Limit</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Scope</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((c) => (
                <tr key={c.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-mono text-yellow-300">{c.code}</td>
                  <td className="px-4 py-3 text-white">{c.discount_amount}{c.discount_type === "percent" ? "%" : "৳"}</td>
                  <td className="px-4 py-3 text-slate-300">{c.used_count} / {c.usage_limit ?? "∞"}</td>
                  <td className="px-4 py-3 text-slate-300">{c.expires_at ? new Date(c.expires_at).toLocaleDateString() : "no"}</td>
                  <td className="px-4 py-3 text-slate-300">{(c.product_ids?.length ?? 0) > 0 ? `${c.product_ids!.length} products` : "All products"}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" className="text-slate-300" onClick={() => openEdit(c)}><Pencil className="h-4 w-4" /></Button>
                      <Button size="sm" variant="ghost" className="text-red-400 hover:bg-red-500/10" onClick={() => del(c.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl bg-slate-900 text-white border-white/10">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit coupon" : "Create coupon"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Coupon code</Label>
              <div className="flex gap-2">
                <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="bg-slate-800 border-slate-700 text-white font-mono" />
                <Button type="button" variant="outline" onClick={() => setCode(genCode())}>
                  <Wand2 className="mr-1 h-4 w-4" /> Generate
                </Button>
              </div>
            </div>
            <div>
              <Label>Discount type</Label>
              <Select value={discountType} onValueChange={(v) => setDiscountType(v as any)}>
                <SelectTrigger className="bg-slate-800 border-slate-700"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed">Fixed (৳)</SelectItem>
                  <SelectItem value="percent">Percent (%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Discount amount</Label>
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="bg-slate-800 border-slate-700 text-white" />
            </div>
            <div>
              <Label>Min purchase (৳)</Label>
              <Input type="number" value={minPurchase} onChange={(e) => setMinPurchase(e.target.value)} placeholder="optional" className="bg-slate-800 border-slate-700 text-white" />
            </div>
            <div>
              <Label>Usage limit</Label>
              <Input type="number" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} placeholder="leave empty = unlimited" className="bg-slate-800 border-slate-700 text-white" />
            </div>
            <div>
              <Label>Expiry date</Label>
              <Input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className="bg-slate-800 border-slate-700 text-white" />
            </div>
            <div className="sm:col-span-2">
              <Label>Restrict to products (paste product IDs comma-separated · empty = all products)</Label>
              <Input value={productLinks} onChange={(e) => setProductLinks(e.target.value)} placeholder="uuid1, uuid2" className="bg-slate-800 border-slate-700 text-white" />
              {products.length > 0 && (
                <details className="mt-2 text-xs text-slate-400">
                  <summary className="cursor-pointer">Show product IDs</summary>
                  <ul className="mt-2 max-h-40 overflow-auto space-y-1">
                    {products.map((p) => (
                      <li key={p.id} className="flex justify-between gap-2"><span>{p.name}</span><code className="text-yellow-300">{p.id}</code></li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save} className="bg-yellow-400 text-slate-900 hover:bg-yellow-300">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
