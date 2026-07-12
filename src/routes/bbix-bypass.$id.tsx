import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Loader2,
  Lock,
  Copy,
  CheckCircle2,
  Wallet,
  AlertCircle,
  ArrowLeft,
  Shield,
  Globe,
  Monitor,
  Smartphone,
} from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { getBbixOrder, payBbixOrderFromWallet } from "@/lib/bbix.functions";
import { createBbixPayment } from "@/lib/dreckshop-pay.functions";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";

export const Route = createFileRoute("/bbix-bypass/$id")({
  head: () => ({ meta: [{ title: "Your Bbix Bypass order — Dreck Shop" }] }),
  component: OrderPage,
});

type Order = {
  id: string;
  status: string;
  cost: number;
  currency: string;
  speed: number;
  duration_days: number;
  username: string;
  password: string | null;
  tag: string | null;
  proxy_ip: string | null;
  proxy_port: number | null;
  proxy_protocol: string | null;
  proxy_server_name: string | null;
  proxy_expires_at: string | null;
  last_error: string | null;
  created_at: string;
};

function OrderPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const fetchOrder = useServerFn(getBbixOrder);
  const payFn = useServerFn(payBbixOrderFromWallet);
  const createGatewayPayment = useServerFn(createBbixPayment);

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [wallet, setWallet] = useState<number>(0);
  const pollRef = useRef<number | null>(null);

  async function reload() {
    try {
      const o = (await fetchOrder({ data: { id } })) as Order;
      setOrder(o);
      return o;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load order");
      return null;
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Load wallet balance
  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("wallet_balance")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => setWallet(Number(data?.wallet_balance ?? 0)));
  }, [user, order?.status]);

  // Poll while paid → delivered
  useEffect(() => {
    if (order?.status === "paid") {
      pollRef.current = window.setInterval(() => reload(), 2500);
      return () => {
        if (pollRef.current) window.clearInterval(pollRef.current);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.status]);

  if (loading) {
    return (
      <SiteLayout>
        <div className="grid min-h-[40vh] place-items-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </SiteLayout>
    );
  }
  if (!order) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-xl p-10 text-center">
          <p className="text-sm text-muted-foreground">Order not found.</p>
          <Link to="/bbix-bypass" className="mt-3 inline-block text-primary hover:underline">
            Create a new one →
          </Link>
        </div>
      </SiteLayout>
    );
  }

  async function onPay() {
    if (!order) return;
    if (wallet < Number(order.cost)) {
      toast.error(`Need ${order.cost}৳ in wallet (you have ${wallet}৳). Top up first.`);
      return;
    }
    setPaying(true);
    try {
      await payFn({ data: { id: order.id } });
      toast.success("Payment received — provisioning your proxy…");
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Payment failed");
    } finally {
      setPaying(false);
    }
  }

  async function onGatewayPay() {
    if (!order) return;
    setRedirecting(true);
    try {
      const r = await createGatewayPayment({
        data: { id: order.id, origin: window.location.origin },
      });
      window.location.href = r.payment_url;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start payment");
      setRedirecting(false);
    }
  }

  return (
    <SiteLayout>
      <div className="mx-auto max-w-[1180px] px-4 py-10">
        <Link
          to="/bbix-bypass"
          className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Bbix Bypass
        </Link>

        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold">Bbix Bypass order</h1>
              <p className="mt-1 font-mono text-xs text-muted-foreground">#{order.id}</p>
            </div>
            <StatusPill status={order.status} />
          </div>

          {/* Order details */}
          <div className="mt-6 grid gap-3 rounded-lg border border-border bg-background/40 p-4 sm:grid-cols-2">
            <KV k="Speed" v={`${order.speed} Mbps`} />
            <KV k="Duration" v={`${order.duration_days} days`} />
            <KV k="Username" v={order.username} mono />
            <KV k="Tag" v={order.tag || "—"} />
            <KV k="Amount due" v={`${order.cost} ৳`} />
          </div>

          {/* States */}
          {order.status === "pending_payment" && (
            <div className="mt-6 space-y-4">
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
                <div className="flex items-center gap-2 font-semibold">
                  <Lock className="h-4 w-4" /> Awaiting payment
                </div>
                <p className="mt-1 text-amber-100/80">
                  Your proxy will be provisioned and the credentials revealed as soon as your
                  payment clears. Until then, your username and password stay encrypted.
                </p>
              </div>

              <div className="rounded-lg border border-border bg-background/40 p-4">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-emerald-400" />
                    <span className="text-sm font-semibold">Pay from wallet</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Balance: <strong className="text-foreground">{wallet}৳</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onPay}
                  disabled={paying || wallet < Number(order.cost)}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-500 py-2.5 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-50"
                >
                  {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  Pay {order.cost}৳ with wallet
                </button>
                {wallet < Number(order.cost) && (
                  <p className="mt-2 text-center text-xs text-amber-300">
                    Top up your wallet to pay this order.
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-border bg-background/40 p-4">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2">
                    <Shield className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold">Pay with bKash / Nagad / Card</span>
                  </div>
                  <span className="text-xs text-muted-foreground">via pay.dreckshop</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  You'll be redirected to a secure payment page and brought back automatically.
                </p>
                <button
                  type="button"
                  onClick={onGatewayPay}
                  disabled={redirecting}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary py-2.5 text-sm font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                >
                  {redirecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                  {redirecting ? "Redirecting…" : `Pay ${order.cost}৳ securely`}
                </button>
              </div>
            </div>
          )}

          {order.status === "paid" && (
            <div className="mt-6 rounded-lg border border-sky-500/40 bg-sky-500/10 p-4 text-sm text-sky-200">
              <div className="flex items-center gap-2 font-semibold">
                <Loader2 className="h-4 w-4 animate-spin" /> Provisioning your proxy…
              </div>
              <p className="mt-1 text-sky-100/80">
                This usually takes a few seconds. This page will refresh automatically.
              </p>
            </div>
          )}

          {order.status === "delivered" && (
            <div className="mt-6 space-y-3">
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                <div className="flex items-center gap-2 font-semibold">
                  <Shield className="h-4 w-4" /> Proxy ready — keep these credentials private.
                </div>
              </div>
              <div className="overflow-hidden rounded-lg border border-border bg-background/40">
                <CredRow label="Host (IP)" value={order.proxy_ip ?? ""} />
                <CredRow label="Port" value={String(order.proxy_port ?? "")} />
                <CredRow label="Protocol" value={order.proxy_protocol ?? "SOCKS5"} />
                <CredRow label="Username" value={order.username} />
                <CredRow label="Password" value={order.password ?? ""} secret />
                <CredRow label="Server" value={order.proxy_server_name ?? ""} />
                <CredRow
                  label="Expires"
                  value={order.proxy_expires_at ? new Date(order.proxy_expires_at).toLocaleString() : "—"}
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  navigator.clipboard.writeText(
                    `${order.proxy_protocol}://${order.username}:${order.password}@${order.proxy_ip}:${order.proxy_port}`,
                  )
                }
                className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:brightness-110"
              >
                <Copy className="h-4 w-4" /> Copy connection string
              </button>
            </div>
          )}

          {order.status === "failed" && (
            <div className="mt-6 rounded-lg border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="h-4 w-4" /> Provisioning failed
              </div>
              <p className="mt-1 text-rose-100/80">
                {order.last_error || "Something went wrong. Your wallet has been refunded."}
              </p>
              <button
                type="button"
                onClick={() => navigate({ to: "/bbix-bypass" })}
                className="mt-3 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:brightness-110"
              >
                Create a new order
              </button>
            </div>
          )}
        </div>

        {/* Product Description */}
        <section className="mt-10 rounded-2xl border border-border bg-card p-8 md:p-10">
          <h2 className="text-xl font-bold text-foreground">What is BBIX Bypass?</h2>
          <div className="mt-5 space-y-5 text-sm leading-7 text-muted-foreground">
            <p className="text-base font-medium text-foreground">
              Boost your internet speed – If your Raw speed 5Mbps and your BDIX 100Mbps, you can convert your BDIX speed into the main internet speed. If you don't have BDIX speed, contact your ISP. We have every package but you need to have BDIX speed. We are just bypassing your BDIX speed into main speed. Kindly check your BDIX speed and main speed then send us a screenshot.
            </p>
            <div className="flex flex-wrap gap-4">
              <a
                href="https://www.speedtest.net/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground hover:border-primary/40 hover:text-primary"
              >
                <Globe className="h-4 w-4" />
                To Check BDIX Speed — Click Here
              </a>
              <a
                href="http://www.speedtest.com.sg/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground hover:border-primary/40 hover:text-primary"
              >
                <Globe className="h-4 w-4" />
                To Check Main Speed — Click Here
              </a>
            </div>
            <p>
              Supercharge your internet experience with Proxy IP BDIX Shocks 5! Unlock lightning-fast download and upload speeds that will leave you amazed. Say goodbye to sluggish transfers and enjoy boosted performance like never before. Whether you're downloading EPIC games, Steam updates, Google files, or any content from various platforms, our proxy server ensures faster downloads and uploads across the board. Connect seamlessly to our FTP server and enjoy the convenience of accelerated transfers. Proxy IP BDIX Shocks 5 is your ultimate solution for faster, smoother, and more efficient online activities.
            </p>
          </div>
        </section>

        {/* Proxy Connect Tools */}
        <section className="mt-10">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-foreground">Proxy Connect Tools</h2>
            <p className="mt-2 text-sm text-muted-foreground">Download the necessary applications for your proxy setup.</p>
            <div className="mx-auto mt-4 h-px w-32 bg-border" />
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {/* Windows */}
            <div className="rounded-xl border border-border bg-[#161b22] p-6">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                <Monitor className="h-5 w-5 text-blue-400" />
              </div>
              <h3 className="text-lg font-bold text-white">Windows</h3>
              <p className="mt-1 text-xs font-bold uppercase tracking-widest text-blue-400">PROXIFIER</p>
              <p className="mt-3 text-sm leading-relaxed text-gray-400">
                Connect to BDIX Bypass SOCKS5 proxy on Windows using Proxifier
              </p>
              <a
                href="https://www.proxifier.com/download/ProxifierSetup.exe"
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-black shadow-lg shadow-orange-500/20 transition hover:brightness-110"
              >
                Download
              </a>
            </div>

            {/* macOS */}
            <div className="rounded-xl border border-border bg-[#161b22] p-6">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-pink-500/10">
                <Monitor className="h-5 w-5 text-pink-400" />
              </div>
              <h3 className="text-lg font-bold text-white">macOS</h3>
              <p className="mt-1 text-xs font-bold uppercase tracking-widest text-pink-400">PROXIFIER</p>
              <p className="mt-3 text-sm leading-relaxed text-gray-400">
                Connect to BDIX Bypass SOCKS5 proxy on macOS using Proxifier
              </p>
              <a
                href="https://www.proxifier.com/download/ProxifierMac.dmg"
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-black shadow-lg shadow-orange-500/20 transition hover:brightness-110"
              >
                Download
              </a>
            </div>

            {/* Android */}
            <div className="rounded-xl border border-border bg-[#161b22] p-6">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
                <Smartphone className="h-5 w-5 text-green-400" />
              </div>
              <h3 className="text-lg font-bold text-white">Android</h3>
              <p className="mt-1 text-xs font-bold uppercase tracking-widest text-green-400">PROXIFIER</p>
              <p className="mt-3 text-sm leading-relaxed text-gray-400">
                Connect to BDIX Bypass SOCKS5 proxy on Android using Proxifier
              </p>
              <a
                href="https://www.proxifier.com/download/#android-tab"
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-black shadow-lg shadow-orange-500/20 transition hover:brightness-110"
              >
                Download
              </a>
            </div>

            {/* iOS */}
            <div className="rounded-xl border border-border bg-[#161b22] p-6 sm:col-span-2 lg:col-span-1">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-pink-500/10">
                <Smartphone className="h-5 w-5 text-pink-400" />
              </div>
              <h3 className="text-lg font-bold text-white">iOS</h3>
              <p className="mt-1 text-xs font-bold uppercase tracking-widest text-pink-400">POTATSO</p>
              <p className="mt-3 text-sm leading-relaxed text-gray-400">
                Connect to BDIX Bypass SOCKS5 proxy on iPhone/iPad using Potatso
              </p>
              <a
                href="https://apps.apple.com/us/app/potatso-lite/id1239860606"
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-orange-500 to-amber-400 px-6 py-2.5 text-sm font-semibold text-black shadow-lg shadow-orange-500/20 transition hover:brightness-110"
              >
                Download
              </a>
            </div>
          </div>
        </section>
      </div>
    </SiteLayout>
  );
}

function KV({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{k}</div>
      <div className={`mt-0.5 text-sm font-medium text-foreground ${mono ? "font-mono" : ""}`}>{v}</div>
    </div>
  );
}

function CredRow({ label, value, secret }: { label: string; value: string; secret?: boolean }) {
  const [show, setShow] = useState(!secret);
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between border-b border-border/60 px-4 py-3 last:border-b-0">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="flex items-center gap-2">
        <code className="rounded bg-muted/40 px-2 py-1 font-mono text-sm text-foreground">
          {secret && !show ? "••••••••••" : value || "—"}
        </code>
        {secret && (
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            {show ? "hide" : "show"}
          </button>
        )}
        {value && (
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(value);
              setCopied(true);
              setTimeout(() => setCopied(false), 1200);
            }}
            className="text-muted-foreground hover:text-foreground"
            title="Copy"
          >
            {copied ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const m: Record<string, { label: string; cls: string }> = {
    pending_payment: { label: "Awaiting payment", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
    paid: { label: "Provisioning", cls: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
    delivered: { label: "Delivered", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
    failed: { label: "Failed", cls: "bg-rose-500/15 text-rose-300 border-rose-500/30" },
    cancelled: { label: "Cancelled", cls: "bg-slate-500/15 text-slate-300 border-slate-500/30" },
  };
  const s = m[status] ?? { label: status, cls: "bg-muted text-muted-foreground border-border" };
  return (
    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${s.cls}`}>{s.label}</span>
  );
}
