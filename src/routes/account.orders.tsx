import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { History, RefreshCw, Link as LinkIcon, CreditCard, Star, Package } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/account/orders")({
  head: () => ({ meta: [{ title: "Order History · Dreck Shop" }] }),
  component: OrdersPage,
});

type OrderItem = { title: string; qty: number; price: string; image?: string };
type Order = {
  id: string;
  date: string;
  status: "Completed" | "Pending" | "Processing" | "Cancelled";
  total: string;
  items: OrderItem[];
};

// TODO: Replace with real orders from database once the orders module ships.
const MOCK_ORDERS: Order[] = [];

function OrdersPage() {
  const [orders] = useState<Order[]>(MOCK_ORDERS);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 600);
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">
            Order History <span className="ml-1 text-sm text-muted-foreground">({orders.length})</span>
          </h2>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={refreshing}
          className="gap-1.5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {orders.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-16 text-center">
          <Package className="h-10 w-10 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">You have no orders yet.</p>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}

function OrderCard({ order }: { order: Order }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-background/40">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
            <LinkIcon className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold">Order #{order.id}</p>
            <p className="text-xs text-muted-foreground">{order.date}</p>
          </div>
        </div>
        <StatusPill status={order.status} />
      </div>

      {/* Items */}
      <div className="divide-y divide-border/60">
        {order.items.map((item, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-muted">
              {item.image && <img src={item.image} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">
                {item.title} <span className="text-muted-foreground">×{item.qty}</span>
              </p>
            </div>
            <p className="text-sm font-semibold text-primary">{item.price}</p>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-3 border-t border-border/60 px-4 py-3">
        <div className="flex items-center gap-2 text-sm">
          <CreditCard className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">Total:</span>
          <span className="text-base font-bold text-primary">{order.total}</span>
        </div>
        <a
          href="https://www.trustpilot.com/review/dreckshop.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-md bg-success px-3 py-1.5 text-xs font-semibold text-success-foreground hover:brightness-110"
        >
          <Star className="h-3.5 w-3.5" /> Rate Us on Trustpilot
        </a>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: Order["status"] }) {
  const styles: Record<Order["status"], string> = {
    Completed: "border-success/40 bg-success/10 text-success",
    Pending: "border-primary/40 bg-primary/10 text-primary",
    Processing: "border-primary/40 bg-primary/10 text-primary",
    Cancelled: "border-destructive/40 bg-destructive/10 text-destructive",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${styles[status]}`}>
      ⬤ {status}
    </span>
  );
}
