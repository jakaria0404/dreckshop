import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Package, Users, ShoppingBag, Wallet, TrendingUp, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/admin/page-header";

export const Route = createFileRoute("/dreck-admin/")({
  component: Dashboard,
});

type Stats = { orders: number; products: number; customers: number; revenue: number; pending: number; today: number };

function Dashboard() {
  const [stats, setStats] = useState<Stats>({ orders: 0, products: 0, customers: 0, revenue: 0, pending: 0, today: 0 });

  useEffect(() => {
    (async () => {
      const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
      const [orders, products, profiles, completed, pending, todayOrders] = await Promise.all([
        supabase.from("orders").select("id", { count: "exact", head: true }),
        supabase.from("products").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("total").eq("status", "completed"),
        supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
        supabase.from("orders").select("id", { count: "exact", head: true }).gte("created_at", todayStart.toISOString()),
      ]);
      const revenue = (completed.data ?? []).reduce((a, r) => a + Number(r.total || 0), 0);
      setStats({
        orders: orders.count ?? 0,
        products: products.count ?? 0,
        customers: profiles.count ?? 0,
        revenue,
        pending: pending.count ?? 0,
        today: todayOrders.count ?? 0,
      });
    })();
  }, []);

  const cards = [
    { label: "Total Orders", value: stats.orders.toLocaleString(), icon: ShoppingBag, accent: "text-yellow-400" },
    { label: "Products", value: stats.products.toLocaleString(), icon: Package, accent: "text-emerald-400" },
    { label: "Customers", value: stats.customers.toLocaleString(), icon: Users, accent: "text-sky-400" },
    { label: "Revenue", value: `${stats.revenue.toLocaleString()}৳`, icon: Wallet, accent: "text-yellow-400" },
    { label: "Today's Orders", value: stats.today.toLocaleString(), icon: TrendingUp, accent: "text-emerald-400" },
    { label: "Pending Orders", value: stats.pending.toLocaleString(), icon: Clock, accent: "text-orange-400" },
  ];

  return (
    <div>
      <PageHeader title="Dashboard" description="Overview of your store" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-white/10 bg-slate-900 p-5 transition hover:border-white/20">
            <div className="mb-3 flex items-center justify-between">
              <c.icon className={`h-5 w-5 ${c.accent}`} />
            </div>
            <div className="text-2xl font-bold text-white">{c.value}</div>
            <div className="mt-1 text-xs text-slate-400">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-slate-900 p-6">
          <h2 className="mb-3 font-semibold text-white">Recent Activity</h2>
          <p className="text-sm text-slate-400">Realtime order activity will appear here as orders come in.</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-slate-900 p-6">
          <h2 className="mb-3 font-semibold text-white">Quick Tips</h2>
          <ul className="space-y-2 text-sm text-slate-300">
            <li>• Add products from the Products module to start selling.</li>
            <li>• Configure payment in Payment Settings before publishing.</li>
            <li>• Manage homepage banners in Banner Manager.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
