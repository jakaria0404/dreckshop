import { createFileRoute, Link } from "@tanstack/react-router";
import { XCircle, ArrowLeft } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";

type Search = { type?: string; order?: string };

export const Route = createFileRoute("/payment/cancel")({
  head: () => ({ meta: [{ title: "Payment cancelled — Dreck Shop" }] }),
  validateSearch: (s: Record<string, unknown>): Search => ({
    type: s.type ? String(s.type) : undefined,
    order: s.order ? String(s.order) : undefined,
  }),
  component: PaymentCancel,
});

function PaymentCancel() {
  const { type, order } = Route.useSearch();
  const backHref =
    type === "bbix" && order
      ? { to: "/bbix-bypass/$id" as const, params: { id: order } }
      : { to: "/" as const };

  return (
    <SiteLayout>
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-full border border-border bg-card">
          <XCircle className="h-10 w-10 text-rose-400" />
        </div>
        <h1 className="mt-6 text-2xl font-bold">Payment cancelled</h1>
        <p className="mt-2 text-muted-foreground">
          No money was charged. You can return and try again whenever you're ready.
        </p>
        <Link
          {...backHref}
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <ArrowLeft className="h-4 w-4" /> Back to your order
        </Link>
      </div>
    </SiteLayout>
  );
}
