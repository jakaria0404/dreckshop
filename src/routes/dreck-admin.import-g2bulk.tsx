import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Search, Download, CheckCircle2, XCircle } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { listG2Games, bulkImportG2Games } from "@/lib/g2bulk.functions";

export const Route = createFileRoute("/dreck-admin/import-g2bulk")({ component: Page });

type Game = { code: string; name: string; image?: string };

function Page() {
  const navigate = useNavigate();
  const list = useServerFn(listG2Games);
  const bulk = useServerFn(bulkImportG2Games);

  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [imported, setImported] = useState<Set<string>>(new Set());
  const [cats, setCats] = useState<Array<{ id: string; name: string; slug: string; parent_id: string | null }>>([]);
  const [catId, setCatId] = useState<string>("_none");
  const [publish, setPublish] = useState(false);
  const [report, setReport] = useState<Array<{ code: string; status: string; reason?: string }>>([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const r: any = await (list as any)();
        if (r?.error) toast.error(r.error);
        setGames((r?.games ?? []).map((g: any) => ({ code: g.code, name: g.name, image: g.image })));
      } finally { setLoading(false); }

      const { data } = await supabase.from("categories").select("id,name,slug,parent_id").order("name");
      setCats((data ?? []) as any);
      const topup = (data ?? []).find((c: any) => c.slug === "top-up");
      if (topup) setCatId(topup.id);

      // Already-imported game codes
      const { data: prods } = await supabase.from("products").select("topup_game_code").not("topup_game_code", "is", null);
      setImported(new Set((prods ?? []).map((p: any) => p.topup_game_code).filter(Boolean)));
    })();
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return games;
    return games.filter((g) => g.name.toLowerCase().includes(needle) || g.code.toLowerCase().includes(needle));
  }, [games, q]);

  function toggle(code: string) {
    setSel((s) => { const n = new Set(s); n.has(code) ? n.delete(code) : n.add(code); return n; });
  }

  function toggleAllVisible() {
    const visible = filtered.filter((g) => !imported.has(g.code)).map((g) => g.code);
    setSel((s) => visible.every((c) => s.has(c)) ? new Set([...s].filter((c) => !visible.includes(c))) : new Set([...s, ...visible]));
  }

  async function importSelected() {
    if (sel.size === 0) return;
    setBusy(true);
    setReport([]);
    try {
      const payload = filtered.filter((g) => sel.has(g.code)).map((g) => ({ code: g.code, name: g.name, image: g.image ?? null }));
      const r: any = await (bulk as any)({ data: { games: payload, category_id: catId === "_none" ? null : catId, publish } });
      setReport(r?.results ?? []);
      const created = (r?.results ?? []).filter((x: any) => x.status === "created").length;
      const skipped = (r?.results ?? []).filter((x: any) => x.status === "skipped").length;
      const failed = (r?.results ?? []).filter((x: any) => x.status === "failed").length;
      toast.success(`${created} created · ${skipped} skipped · ${failed} failed`);
      setImported((prev) => new Set([...prev, ...payload.map((p) => p.code)]));
      setSel(new Set());
    } catch (e: any) {
      toast.error(e?.message ?? "Import failed");
    } finally { setBusy(false); }
  }

  return (
    <div>
      <PageHeader
        title="Import from G2Bulk"
        description="Pick games to upload as products. Prices, denominations and player-ID validation are wired to the live G2Bulk API automatically — you just need to set image, description and SEO after."
        actions={
          <Button onClick={() => navigate({ to: "/dreck-admin/products" })} variant="outline">View products</Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-slate-900 p-4">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search game by name or code…" className="border-white/10 bg-slate-950 pl-9 text-white" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Category:</span>
          <Select value={catId} onValueChange={setCatId}>
            <SelectTrigger className="h-9 w-[200px] border-white/10 bg-slate-950 text-sm text-white"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_none">— None —</SelectItem>
              {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.parent_id ? "↳ " : ""}{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-300">
          <Switch checked={publish} onCheckedChange={setPublish} /> Publish immediately
        </label>
        <Button
          className="ml-auto bg-yellow-400 text-slate-900 hover:bg-yellow-300"
          disabled={sel.size === 0 || busy}
          onClick={importSelected}
        >
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
          Import {sel.size} selected
        </Button>
      </div>

      {report.length > 0 && (
        <div className="mb-4 rounded-xl border border-white/10 bg-slate-900 p-4">
          <h3 className="mb-2 text-sm font-semibold text-white">Last import</h3>
          <ul className="space-y-1 text-xs">
            {report.map((r, i) => (
              <li key={i} className="flex items-center gap-2">
                {r.status === "created" ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> :
                 r.status === "skipped" ? <CheckCircle2 className="h-3.5 w-3.5 text-slate-400" /> :
                 <XCircle className="h-3.5 w-3.5 text-red-400" />}
                <span className="text-slate-200">{r.code}</span>
                <span className="text-slate-500">— {r.status}{r.reason ? ` (${r.reason})` : ""}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-white/10 bg-slate-900">
        {loading ? (
          <div className="flex justify-center p-10"><Loader2 className="h-5 w-5 animate-spin text-yellow-400" /></div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">No games match.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-white/10 text-left text-xs uppercase text-slate-400">
              <tr>
                <th className="w-10 px-4 py-3"><Checkbox onCheckedChange={toggleAllVisible} aria-label="Toggle all visible" /></th>
                <th className="px-4 py-3">Game</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((g) => {
                const already = imported.has(g.code);
                return (
                  <tr key={g.code} className={already ? "opacity-60" : ""}>
                    <td className="px-4 py-2">
                      <Checkbox disabled={already} checked={sel.has(g.code)} onCheckedChange={() => toggle(g.code)} aria-label={g.name} />
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-3">
                        {g.image ? <img src={g.image} alt="" className="h-8 w-8 rounded object-cover" /> : <div className="h-8 w-8 rounded bg-slate-800" />}
                        <span className="text-white">{g.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2 font-mono text-xs text-slate-400">{g.code}</td>
                    <td className="px-4 py-2 text-right">
                      {already
                        ? <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300">Imported</span>
                        : <span className="text-xs text-slate-500">—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
