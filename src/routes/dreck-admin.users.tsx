import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search, Loader2, Pencil, Eye, X, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/admin/page-header";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/dreck-admin/users")({ component: Page });

type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  wallet_balance: number;
  created_at: string;
};

function Page() {
  const [rows, setRows] = useState<(Profile & { orders: number; spent: number })[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [wallet, setWallet] = useState("");

  async function load() {
    setLoading(true);
    let q1 = supabase.from("profiles").select("id,email,full_name,phone,wallet_balance,created_at").order("created_at", { ascending: false });
    if (q.trim()) q1 = q1.or(`email.ilike.%${q.trim()}%,full_name.ilike.%${q.trim()}%`);
    const { data: profiles } = await q1;
    const ids = (profiles ?? []).map((p) => p.id);
    const { data: orders } = ids.length
      ? await supabase.from("orders").select("user_id,total,status").in("user_id", ids)
      : { data: [] as any[] };
    const agg: Record<string, { orders: number; spent: number }> = {};
    for (const o of orders ?? []) {
      if (!o.user_id) continue;
      agg[o.user_id] = agg[o.user_id] || { orders: 0, spent: 0 };
      agg[o.user_id].orders++;
      if (o.status === "completed") agg[o.user_id].spent += Number(o.total || 0);
    }
    setRows((profiles ?? []).map((p) => ({ ...p, ...(agg[p.id] ?? { orders: 0, spent: 0 }) })) as any);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function openEdit(p: Profile) {
    setEditing(p);
    setFullName(p.full_name ?? "");
    setPhone(p.phone ?? "");
    setWallet(String(p.wallet_balance ?? 0));
  }

  async function save() {
    if (!editing) return;
    const { error } = await supabase.from("profiles").update({
      full_name: fullName || null,
      phone: phone || null,
      wallet_balance: Number(wallet || 0),
    }).eq("id", editing.id);
    if (error) return toast.error(error.message);
    toast.success("User updated");
    setEditing(null);
    load();
  }

  return (
    <div>
      <PageHeader title="All users" description="Every registered customer on your store." />
      <div className="mb-4 flex gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} placeholder="Search by name or email…" className="border-white/10 bg-slate-900 pl-9 text-white" />
        </div>
        <Button variant="outline" onClick={load}>Search</Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/10 bg-slate-900">
        {loading ? (
          <div className="flex justify-center p-10"><Loader2 className="h-5 w-5 animate-spin text-yellow-400" /></div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">No users yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-white/10 text-left text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Spent</th>
                <th className="px-4 py-3">Wallet</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((u) => (
                <tr key={u.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 text-white">{u.full_name ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-300">{u.email}</td>
                  <td className="px-4 py-3 text-slate-300">{u.orders}</td>
                  <td className="px-4 py-3 text-slate-300">{u.spent}৳</td>
                  <td className="px-4 py-3 text-slate-300">{u.wallet_balance}৳</td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="ghost" className="text-slate-300" onClick={() => openEdit(u)}><Pencil className="h-4 w-4" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="bg-slate-900 text-white border-white/10">
          <DialogHeader>
            <DialogTitle>Edit user</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Email (read-only)</Label>
              <Input disabled value={editing?.email ?? ""} className="bg-slate-800 border-slate-700 text-slate-400" />
            </div>
            <div><Label>Full name</Label><Input value={fullName} onChange={(e) => setFullName(e.target.value)} className="bg-slate-800 border-slate-700 text-white" /></div>
            <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} className="bg-slate-800 border-slate-700 text-white" /></div>
            <div><Label>Wallet balance (৳)</Label><Input type="number" value={wallet} onChange={(e) => setWallet(e.target.value)} className="bg-slate-800 border-slate-700 text-white" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={save} className="bg-yellow-400 text-slate-900 hover:bg-yellow-300"><Save className="mr-1 h-4 w-4" /> Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
