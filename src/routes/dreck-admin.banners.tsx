import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, X, Save, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export const Route = createFileRoute("/dreck-admin/banners")({ component: Page });

const SLOTS = [
  { key: "home_1", label: "Home 1", desc: "Largest hero banner (left of home page)" },
  { key: "home_up_1", label: "Home UP 1", desc: "Right-top small banner on home page" },
  { key: "home_down_2", label: "Home Down 2", desc: "Right-bottom small banner on home page" },
  { key: "product_up_1", label: "Product Page UP 1", desc: "Top banner on product page" },
  { key: "product_down_2", label: "Product Down 2", desc: "Bottom (trust / govt approval) banner" },
];

type B = { id?: string; image_url: string; link_url: string; sort_order: number; _new?: boolean; _deleted?: boolean };

function Page() {
  const [bySlot, setBySlot] = useState<Record<string, B[]>>({});
  const [loading, setLoading] = useState(true);
  const [savingSlot, setSavingSlot] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from("banners").select("*").order("sort_order");
    const m: Record<string, B[]> = {};
    for (const s of SLOTS) m[s.key] = [];
    for (const r of data ?? []) {
      m[r.slot] = m[r.slot] || [];
      m[r.slot].push({ id: r.id, image_url: r.image_url, link_url: r.link_url ?? "", sort_order: r.sort_order });
    }
    setBySlot(m);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function update(slot: string, idx: number, patch: Partial<B>) {
    setBySlot((m) => ({ ...m, [slot]: m[slot].map((b, i) => (i === idx ? { ...b, ...patch } : b)) }));
  }
  function add(slot: string) {
    setBySlot((m) => ({ ...m, [slot]: [...(m[slot] ?? []), { image_url: "", link_url: "", sort_order: (m[slot]?.length ?? 0), _new: true }] }));
  }
  function remove(slot: string, idx: number) {
    setBySlot((m) => ({
      ...m,
      [slot]: m[slot].map((b, i) => (i === idx ? { ...b, _deleted: true } : b)),
    }));
  }

  async function saveSlot(slot: string) {
    setSavingSlot(slot);
    try {
      const rows = bySlot[slot] ?? [];
      for (let i = 0; i < rows.length; i++) {
        const b = rows[i];
        if (b._deleted && b.id) {
          await supabase.from("banners").delete().eq("id", b.id);
        } else if (b._deleted) {
          // local-only, ignore
        } else if (b.id) {
          await supabase.from("banners").update({ image_url: b.image_url, link_url: b.link_url || null, sort_order: i }).eq("id", b.id);
        } else if (b.image_url) {
          await supabase.from("banners").insert({ slot, image_url: b.image_url, link_url: b.link_url || null, sort_order: i });
        }
      }
      toast.success(`${slot} saved`);
      load();
    } catch (e: any) {
      toast.error(e?.message ?? "Save failed");
    } finally {
      setSavingSlot(null);
    }
  }

  if (loading) return <div className="flex justify-center p-10"><Loader2 className="h-5 w-5 animate-spin text-yellow-400" /></div>;

  return (
    <div>
      <PageHeader title="Banner manager" description="Upload, edit and remove banners for every slot on your site." />
      <div className="space-y-6">
        {SLOTS.map((s) => {
          const rows = (bySlot[s.key] ?? []).filter((b) => !b._deleted);
          return (
            <div key={s.key} className="rounded-xl border border-white/10 bg-slate-900 p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white">{s.label}</h3>
                  <p className="text-xs text-slate-400">{s.desc}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => add(s.key)}>
                    <Plus className="mr-1 h-4 w-4" /> Add image
                  </Button>
                  <Button size="sm" onClick={() => saveSlot(s.key)} disabled={savingSlot === s.key} className="bg-yellow-400 text-slate-900 hover:bg-yellow-300">
                    <Save className="mr-1 h-4 w-4" /> Save
                  </Button>
                </div>
              </div>

              {rows.length === 0 ? (
                <p className="text-sm text-slate-500">No banners. Click "Add image".</p>
              ) : (
                <div className="grid gap-3">
                  {(bySlot[s.key] ?? []).map((b, idx) =>
                    b._deleted ? null : (
                      <div key={idx} className="grid gap-3 rounded-lg border border-white/10 bg-slate-950 p-3 sm:grid-cols-[120px_1fr_1fr_auto]">
                        <div className="grid h-20 w-full place-items-center overflow-hidden rounded bg-slate-800 sm:w-[120px]">
                          {b.image_url ? <img src={b.image_url} alt="" className="h-full w-full object-cover" /> : <span className="text-xs text-slate-500">preview</span>}
                        </div>
                        <Input
                          placeholder="Image URL"
                          value={b.image_url}
                          onChange={(e) => update(s.key, idx, { image_url: e.target.value })}
                          className="bg-slate-800 border-slate-700 text-white"
                        />
                        <Input
                          placeholder="Link URL (optional, opens when banner clicked)"
                          value={b.link_url}
                          onChange={(e) => update(s.key, idx, { link_url: e.target.value })}
                          className="bg-slate-800 border-slate-700 text-white"
                        />
                        <Button variant="ghost" size="sm" className="text-red-400 hover:bg-red-500/10" onClick={() => remove(s.key, idx)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ),
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
