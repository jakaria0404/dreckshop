import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, Trash2, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/dreck-admin/orders/$id")({ component: Page });

const STATUSES = ["pending", "processing", "completed", "refunded", "failed", "cancelled"];

function Page() {
  const { id } = Route.useParams();
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [note, setNote] = useState("");

  async function load() {
    setLoading(true);
    const [o, i, n] = await Promise.all([
      supabase.from("orders").select("*").eq("id", id).single(),
      supabase.from("order_items").select("*").eq("order_id", id),
      supabase.from("order_notes").select("*").eq("order_id", id).order("created_at", { ascending: false }),
    ]);
    setOrder(o.data);
    setItems(i.data ?? []);
    setNotes(n.data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [id]);

  async function setStatus(s: string) {
    const { error } = await supabase.from("orders").update({ status: s }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Status updated");
    setOrder((o: any) => ({ ...o, status: s }));
  }

  async function saveNote() {
    if (!note.trim()) return;
    const { error } = await supabase.from("order_notes").insert({
      order_id: id,
      content: note.trim(),
      visible_to_customer: true,
    });
    if (error) return toast.error(error.message);
    setNote("");
    load();
  }

  async function delNote(nid: string) {
    if (!confirm("Delete this note?")) return;
    await supabase.from("order_notes").delete().eq("id", nid);
    load();
  }

  if (loading || !order) {
    return <div className="flex justify-center p-10"><Loader2 className="h-5 w-5 animate-spin text-yellow-400" /></div>;
  }

  const created = new Date(order.created_at);

  return (
    <div className="space-y-6">
      <Link to="/dreck-admin/orders" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Back to orders
      </Link>
      <h1 className="text-2xl font-bold text-white">Order #{order.order_number} details</h1>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-white/10 bg-slate-900 p-6">
            <h2 className="mb-3 font-semibold text-white">General</h2>
            <div className="grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
              <div>Date created: <span className="text-white">{created.toLocaleDateString()}</span></div>
              <div>Time: <span className="text-white">{created.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span></div>
              <div className="sm:col-span-2">
                <div className="mb-1 text-xs uppercase text-slate-500">Status</div>
                <Select value={order.status} onValueChange={setStatus}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white max-w-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-slate-900 p-6">
            <h2 className="mb-3 font-semibold text-white">Payment info</h2>
            <div className="grid gap-2 text-sm text-slate-300 sm:grid-cols-2">
              <div>Method: <span className="text-white">{order.payment_method ?? "—"}</span></div>
              <div>Status: <span className="text-white">{order.payment_status ?? "—"}</span></div>
              <div>Transaction ID: <span className="font-mono text-yellow-300">{order.transaction_id ?? "—"}</span></div>
              <div>Phone: <span className="text-white">{order.customer_phone ?? "—"}</span></div>
              <div>Email: <span className="text-white">{order.customer_email ?? "—"}</span></div>
              <div>Customer: <span className="text-white">{order.customer_name ?? "—"}</span></div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-slate-900 p-6">
            <h2 className="mb-3 font-semibold text-white">Items</h2>
            <div className="divide-y divide-white/5">
              {items.map((it) => (
                <div key={it.id} className="flex items-center gap-3 py-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-slate-800">
                    {it.image_url && <img src={it.image_url} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="truncate text-white">{it.product_name}</div>
                    {it.variation_name && <div className="text-xs text-slate-400">{it.variation_name}</div>}
                  </div>
                  <div className="text-right text-sm text-slate-300">
                    {it.price}৳ × {it.quantity} = <span className="text-white">{it.total}৳</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-1 border-t border-white/10 pt-4 text-sm text-slate-300">
              <div className="flex justify-between"><span>Subtotal</span><span>{order.subtotal}৳</span></div>
              <div className="flex justify-between"><span>Coupon</span><span>{order.coupon_code ? `${order.coupon_code} (-${order.coupon_discount}৳)` : "No"}</span></div>
              <div className="flex justify-between text-base font-semibold text-white"><span>Total</span><span>{order.total}৳</span></div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-slate-900 p-6">
            <h2 className="mb-3 font-semibold text-white">Customer order note</h2>
            <Textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note to send to the customer…"
              className="bg-slate-800 border-slate-700 text-white"
            />
            <div className="mt-2 flex justify-end">
              <Button onClick={saveNote} className="bg-yellow-400 text-slate-900 hover:bg-yellow-300">
                <Save className="mr-1 h-4 w-4" /> Save & send
              </Button>
            </div>
            <div className="mt-4 space-y-2">
              {notes.length === 0 && <p className="text-xs text-slate-500">No notes sent yet.</p>}
              {notes.map((n) => (
                <div key={n.id} className="flex items-start gap-2 rounded-lg border border-white/10 bg-slate-950 p-3">
                  <div className="flex-1">
                    <p className="text-sm text-slate-200">{n.content}</p>
                    <p className="mt-1 text-xs text-slate-500">{new Date(n.created_at).toLocaleString()}</p>
                  </div>
                  <Button size="sm" variant="ghost" className="text-red-400 hover:bg-red-500/10" onClick={() => delNote(n.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-slate-900 p-6">
            <h3 className="mb-2 font-semibold text-white">Custom fields</h3>
            {order.custom_fields && Object.keys(order.custom_fields).length > 0 ? (
              <dl className="space-y-2 text-sm">
                {Object.entries(order.custom_fields).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-slate-500">{k}</dt>
                    <dd className="text-slate-200">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-xs text-slate-500">No custom fields submitted.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
