import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, Loader2, ShoppingCart, Tag, Trash2 } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { useCart, cartSubtotal } from "@/lib/cart";
import { placeOrder, previewCoupon } from "@/lib/checkout.functions";

export const Route = createFileRoute("/checkout")({
  head: () => ({ meta: [{ title: "Checkout — Dreck Shop" }] }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const navigate = useNavigate();
  const { user, loading: userLoading } = useAuth();
  const items = useCart((s) => s.items);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const clear = useCart((s) => s.clear);

  const subtotal = useMemo(() => cartSubtotal(items), [items]);

  /* ---------- billing form ---------- */
  const [billing, setBilling] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    country: "Bangladesh",
    city: "",
  });
  const [notes, setNotes] = useState("");

  // Pre-fill from Supabase profile
  useEffect(() => {
    if (!user) return;
    const meta = (user.user_metadata ?? {}) as { full_name?: string; phone?: string };
    const [first, ...rest] = (meta.full_name ?? "").split(" ");
    setBilling((b) => ({
      ...b,
      firstName: b.firstName || first || "",
      lastName: b.lastName || rest.join(" ") || "",
      email: b.email || user.email || "",
      phone: b.phone || meta.phone || "",
    }));
  }, [user]);

  /* ---------- coupon ---------- */
  const [couponOpen, setCouponOpen] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [couponState, setCouponState] = useState<
    | { ok: true; code: string; discount: number; label: string }
    | { ok: false; message: string }
    | null
  >(null);
  const previewFn = useServerFn(previewCoupon);

  const applyCoupon = async () => {
    if (!coupon.trim()) return;
    try {
      const r = await previewFn({ data: { code: coupon, subtotal } });
      setCouponState(r);
    } catch (e) {
      setCouponState({ ok: false, message: e instanceof Error ? e.message : "Invalid" });
    }
  };

  const discount = couponState && couponState.ok ? couponState.discount : 0;
  const total = Math.max(0, subtotal - discount);

  /* ---------- place order ---------- */
  const placeOrderFn = useServerFn(placeOrder);
  const [placing, setPlacing] = useState(false);

  const handlePlaceOrder = async () => {
    if (items.length === 0) return;
    if (!user) {
      navigate({ to: "/auth" });
      return;
    }
    if (!billing.firstName || !billing.lastName || !billing.phone || !billing.email) {
      toast.error("Please fill in your billing information.");
      return;
    }
    setPlacing(true);
    try {
      const r = await placeOrderFn({
        data: {
          items: items.map((i) => ({
            productId: i.productId,
            variationId: i.variationId,
            qty: i.qty,
            customFields: i.customFields,
            meta: i.meta,
            fulfillmentType: i.fulfillmentType,
          })),
          billing,
          notes,
          couponCode: couponState && couponState.ok ? couponState.code : "",
          origin: typeof window !== "undefined" ? window.location.origin : "",
        },
      });
      // Cart will be cleared after gateway confirms. For now hold onto it
      // in case the user cancels and returns. We clear on successful return.
      sessionStorage.setItem("dreck:lastOrder", r.orderId);
      window.location.href = r.paymentUrl;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not place order");
      setPlacing(false);
    }
  };

  /* ---------- empty cart ---------- */
  if (items.length === 0) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-2xl px-4 py-24 text-center">
          <ShoppingCart className="mx-auto h-14 w-14 text-muted-foreground" />
          <h1 className="mt-6 text-3xl font-bold">Your cart is empty</h1>
          <p className="mt-2 text-muted-foreground">Add a product or service to continue.</p>
          <Button asChild className="mt-8 bg-primary text-primary-foreground hover:bg-primary/90">
            <Link to="/">Continue shopping</Link>
          </Button>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-10">
        <h1 className="mb-8 text-center text-4xl font-semibold tracking-tight">Checkout</h1>

        {/* Coupon ribbon */}
        <div className="mb-8 rounded-md border border-primary/40 bg-primary/10 px-4 py-3">
          <button
            type="button"
            onClick={() => setCouponOpen((v) => !v)}
            className="flex w-full items-center gap-2 text-sm text-primary"
          >
            <Tag className="h-4 w-4" />
            <span>
              Have a coupon? <span className="font-semibold underline">Click here to enter your code</span>
            </span>
            <ChevronDown className={`ml-auto h-4 w-4 transition-transform ${couponOpen ? "rotate-180" : ""}`} />
          </button>
          {couponOpen && (
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Input
                value={coupon}
                onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                placeholder="Enter coupon code"
                className="bg-background"
              />
              <Button onClick={applyCoupon} variant="secondary">Apply</Button>
              {couponState && (
                <span className={`self-center text-xs ${couponState.ok ? "text-emerald-400" : "text-rose-400"}`}>
                  {couponState.ok ? `✓ ${couponState.label} applied` : couponState.message}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_420px]">
          {/* ------------------ Billing form ------------------ */}
          <section>
            <div className="border-b border-border pb-2">
              <h2 className="text-2xl font-semibold">Billing details</h2>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field label="First name" required>
                <Input value={billing.firstName} onChange={(e) => setBilling({ ...billing, firstName: e.target.value })} className="bg-card" />
              </Field>
              <Field label="Last name" required>
                <Input value={billing.lastName} onChange={(e) => setBilling({ ...billing, lastName: e.target.value })} className="bg-card" />
              </Field>
              <Field label="Phone" required className="sm:col-span-2">
                <Input type="tel" value={billing.phone} onChange={(e) => setBilling({ ...billing, phone: e.target.value })} className="bg-card" />
              </Field>
              <Field label="Email address" required className="sm:col-span-2">
                <Input type="email" value={billing.email} onChange={(e) => setBilling({ ...billing, email: e.target.value })} className="bg-card" />
              </Field>
              <Field label="Country / Region (optional)" className="sm:col-span-2">
                <select
                  value={billing.country}
                  onChange={(e) => setBilling({ ...billing, country: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
                >
                  {["Bangladesh", "India", "Pakistan", "United States", "United Kingdom", "Other"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Town / City (optional)" className="sm:col-span-2">
                <Input value={billing.city} onChange={(e) => setBilling({ ...billing, city: e.target.value })} className="bg-card" />
              </Field>
            </div>

            <div className="mt-12 border-b border-border pb-2">
              <h2 className="text-2xl font-semibold">Additional information</h2>
            </div>
            <Field label="Order notes (optional)" className="mt-6">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes about your order, e.g. special notes for delivery."
                className="min-h-[110px] bg-card"
              />
            </Field>
          </section>

          {/* ------------------ Order summary ------------------ */}
          <aside className="h-fit rounded-md border border-border bg-card/40 p-6">
            <h2 className="text-2xl font-semibold">Your order</h2>
            <Separator className="my-4" />

            <div className="flex justify-between text-sm font-semibold">
              <span>Product</span>
              <span>Subtotal</span>
            </div>

            <ul className="mt-3 space-y-3">
              {items.map((it) => (
                <li key={it.key} className="flex items-start justify-between gap-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">
                      {it.name}{" "}
                      <span className="text-muted-foreground">× </span>
                      <input
                        type="number"
                        min={1}
                        value={it.qty}
                        onChange={(e) => setQty(it.key, Number(e.target.value))}
                        className="w-12 rounded border border-border bg-background px-1 py-0.5 text-xs"
                      />
                    </div>
                    {it.customFields && Object.entries(it.customFields).filter(([k]) => k !== "bbix").length > 0 && (
                      <ul className="mt-1 text-xs text-muted-foreground">
                        {Object.entries(it.customFields)
                          .filter(([k]) => k !== "bbix")
                          .map(([k, v]) => (
                            <li key={k}>
                              {k}: <span className="text-foreground">{String(v)}</span>
                            </li>
                          ))}
                      </ul>
                    )}
                    <button
                      type="button"
                      onClick={() => remove(it.key)}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] text-rose-400 hover:underline"
                    >
                      <Trash2 className="h-3 w-3" /> remove
                    </button>
                  </div>
                  <div className="whitespace-nowrap text-emerald-400">
                    {it.price * it.qty}৳
                  </div>
                </li>
              ))}
            </ul>

            <Separator className="my-4" />
            <Row label="Subtotal" value={`${subtotal}৳`} />
            {discount > 0 && couponState && couponState.ok && (
              <Row label={`Coupon (${couponState.code})`} value={`−${discount}৳`} />
            )}
            <Row label="Total" value={`${total}৳`} bold />

            <div className="mt-5 rounded-md border border-border bg-background/60 p-4">
              <div className="text-sm font-semibold">Pay via Automatic Payment Gateway</div>
              <div className="mt-1 text-xs text-muted-foreground">
                Pay via bKash, Nagad, Bank, Visa &amp; Crypto supported.<br />
                Payment is automatic and secure.
              </div>
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              Your personal data will be used to process your order, support your experience throughout this website,
              and for other purposes described in our privacy policy.
            </p>

            <Button
              type="button"
              onClick={handlePlaceOrder}
              disabled={placing || userLoading}
              className="mt-5 h-12 w-full rounded-full bg-primary text-base font-semibold text-primary-foreground hover:bg-primary/90"
            >
              {placing ? <Loader2 className="h-4 w-4 animate-spin" /> : "Place order"}
            </Button>

            {!user && !userLoading && (
              <p className="mt-3 text-center text-xs text-amber-300">
                You will be asked to sign in before payment.
              </p>
            )}

            {items.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirm("Clear your cart?")) clear();
                }}
                className="mt-3 w-full text-center text-xs text-muted-foreground hover:text-foreground"
              >
                Clear cart
              </button>
            )}
          </aside>
        </div>
      </div>
    </SiteLayout>
  );
}

function Field({
  label,
  required,
  children,
  className = "",
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label className="mb-1.5 block text-xs uppercase tracking-wide text-muted-foreground">
        {label} {required && <span className="text-primary">*</span>}
      </Label>
      {children}
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between py-1 text-sm ${bold ? "text-base font-semibold" : ""}`}>
      <span>{label}</span>
      <span className={bold ? "text-emerald-400" : "text-emerald-400"}>{value}</span>
    </div>
  );
}
