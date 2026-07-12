import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, Search, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/admin/page-header";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/dreck-admin/orders")({ component: Page });

type Order = {
  id: string;
  order_number: string;
  status: string;
  total: number;
  currency: string;
  created_at: string;
};

const STATUS_CLASS: Record<string, string> = {
  pending: "bg-yellow-500/15 text-yellow-300",
  processing: "bg-sky-500/15 text-sky-300",
  completed: "bg-emerald-500/15 text-emerald-300",
  refunded: "bg-purple-500/15 text-purple-300",
  failed: "bg-red-500/15 text-red-300",
  cancelled: "bg-slate-500/15 text-slate-300",
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return `${Math.floor(d / 7)}w`;
}

function Page() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (path !== "/dreck-admin/orders") return <Outlet />;
  return <OrderList />;
}

function OrderList() {
  const [rows, setRows] = useState<(Order & { item_count: number })[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    let query = supabase
      .from("orders")
      .select("id,order_number,status,total,currency,created_at, order_items(id)")
      .order("created_at", { ascending: false });
    if (q.trim()) query = query.ilike("order_number", `%${q.trim()}%`);
    const { data } = await query;
    setRows(
      (data ?? []).map((o: any) => ({ ...o, item_count: (o.order_items ?? []).length })),
    );
    setLoading(false);
  }

  useEffect(() => {
    load();
    const ch = supabase
      .channel("orders-list")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);

  return (
    <div>
      <PageHeader title="All orders" description="Every customer order, newest first" />
      <div className="mb-4 flex gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
            placeholder="Search by order ID…"
            className="border-white/10 bg-slate-900 pl-9 text-white"
          />
        </div>
        <Button variant="outline" onClick={load}>Search</Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/10 bg-slate-900">
        {loading ? (
          <div className="flex justify-center p-10"><Loader2 className="h-5 w-5 animate-spin text-yellow-400" /></div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">No orders yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-white/10 text-left text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Quantity</th>
                <th className="px-4 py-3">Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((o) => (
                <tr key={o.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <Link to="/dreck-admin/orders/$id" params={{ id: o.id }} className="flex items-center gap-2 font-mono text-yellow-300 hover:underline">
                      <Eye className="h-4 w-4" /> #{o.order_number}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{timeAgo(o.created_at)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs capitalize ${STATUS_CLASS[o.status] ?? "bg-slate-700 text-slate-300"}`}>
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{o.item_count}x</td>
                  <td className="px-4 py-3 font-medium text-white">{o.total}৳</td>
                  <td className="px-4 py-3 text-right">
                    <Link to="/dreck-admin/orders/$id" params={{ id: o.id }} className="text-xs text-yellow-300 hover:underline">View</Link>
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
