import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, CheckCircle2, XCircle, Clock } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { verifyDreckshopPayment } from "@/lib/dreckshop-pay.functions";

type Search = {
  transactionId?: string;
  type?: string;
  order?: string;
  status?: string;
};

export const Route = createFileRoute("/payment/return")({
  head: () => ({ meta: [{ title: "Payment status — Dreck Shop" }] }),
  validateSearch: (s: Record<string, unknown>): Search => ({
    transactionId: s.transactionId ? String(s.transactionId) : undefined,
    type: s.type ? String(s.type) : undefined,
    order: s.order ? String(s.order) : undefined,
    status: s.status ? String(s.status) : undefined,
  }),
  component: PaymentReturn,
});

function PaymentReturn() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const verify = useServerFn(verifyDreckshopPayment);
  const ran = useRef(false);
  const [state, setState] = useState<"verifying" | "success" | "pending" | "error">("verifying");
  const [message, setMessage] = useState<string>("Verifying your payment…");

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const txn = search.transactionId;
    if (!txn) {
      setState("error");
      setMessage("Missing transaction id from gateway response.");
      return;
    }
    verify({ data: { transactionId: txn } })
      .then((r) => {
        if (r.status === "COMPLETED") {
          setState("success");
          setMessage("Payment confirmed. Redirecting…");
          if (r.type === "checkout") {
            try {
              const raw = localStorage.getItem("dreck:cart:v1");
              if (raw) {
                const parsed = JSON.parse(raw);
                parsed.state = { ...(parsed.state ?? {}), items: [] };
                localStorage.setItem("dreck:cart:v1", JSON.stringify(parsed));
              }
            } catch { /* ignore */ }
          }
          setTimeout(() => {
            if (r.type === "bbix" && r.orderId) {
              navigate({ to: "/bbix-bypass/$id", params: { id: r.orderId } });
            } else if (r.orderId) {
              navigate({ to: "/account/orders" });
            } else {
              navigate({ to: "/" });
            }
          }, 1200);
        } else if (r.status === "PENDING") {
          setState("pending");
          setMessage("Your payment is still being processed by the gateway. Please refresh in a few seconds.");
        } else {
          setState("error");
          setMessage(`Gateway returned status: ${r.status}`);
        }
      })
      .catch((e) => {
        setState("error");
        setMessage(e instanceof Error ? e.message : "Verification failed.");
      });
  }, [search.transactionId, verify, navigate]);

  const Icon =
    state === "success" ? CheckCircle2 : state === "pending" ? Clock : state === "error" ? XCircle : Loader2;
  const color =
    state === "success" ? "text-emerald-400" : state === "pending" ? "text-amber-300" : state === "error" ? "text-rose-400" : "text-sky-400";

  return (
    <SiteLayout>
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-full border border-border bg-card">
          <Icon className={`h-10 w-10 ${color} ${state === "verifying" ? "animate-spin" : ""}`} />
        </div>
        <h1 className="mt-6 text-2xl font-bold">
          {state === "verifying" && "Verifying payment"}
          {state === "success" && "Payment successful"}
          {state === "pending" && "Payment pending"}
          {state === "error" && "Payment problem"}
        </h1>
        <p className="mt-2 text-muted-foreground">{message}</p>
        {search.transactionId && (
          <p className="mt-4 font-mono text-xs text-muted-foreground">TXN: {search.transactionId}</p>
        )}
      </div>
    </SiteLayout>
  );
}
