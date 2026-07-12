import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Loader2,
  Shield,
  Zap,
  Server as ServerIcon,
  Eye,
  EyeOff,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  Lock,
  X,
  Monitor,
  Smartphone,
  Globe,
} from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  listBbixServers,
  quoteBbixProxy,
  listMyBbixOrders,
} from "@/lib/bbix.functions";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";

export const Route = createFileRoute("/bbix-bypass")({
  head: () => ({
    meta: [
      { title: "Bbix Bypass — Premium SOCKS5 Proxies | Dreck Shop" },
      {
        name: "description",
        content:
          "Generate your own premium Bbix Bypass SOCKS5 proxy. Choose speed, duration and server. Auto-delivered after payment.",
      },
    ],
  }),
  component: BbixPage,
});

type ServerItem = {
  id: number;
  name: string;
  speed: number;
  load: string;
  has_ftp: boolean;
  available: boolean;
};

function randomStr(len: number) {
  const a = "abcdefghjkmnpqrstuvwxyz23456789";
  const b = new Uint8Array(len);
  crypto.getRandomValues(b);
  let s = "";
  for (let i = 0; i < len; i++) s += a[b[i] % a.length];
  return s;
}

const SPEEDS = [20, 30, 40, 50, 60, 100, 200];
const DURATIONS = [
  { label: "7 days", value: 7 },
  { label: "1 month", value: 30 },
  { label: "1 year", value: 365 },
];

function BbixPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const fetchServers = useServerFn(listBbixServers);
  const quoteFn = useServerFn(quoteBbixProxy);
  const fetchMine = useServerFn(listMyBbixOrders);

  const [servers, setServers] = useState<ServerItem[]>([]);
  const [smartSelect, setSmartSelect] = useState(true);
  const [loadingServers, setLoadingServers] = useState(true);

  const [speed, setSpeed] = useState(100);
  const [duration, setDuration] = useState(30);
  const [serverId, setServerId] = useState<number | null>(null);
  const [username, setUsername] = useState(() => "u_" + randomStr(8));
  const [password, setPassword] = useState(() => randomStr(14));
  const [showPwd, setShowPwd] = useState(false);
  const [tag, setTag] = useState("");
  const [cost, setCost] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);

  const [mine, setMine] = useState<Awaited<ReturnType<typeof listMyBbixOrders>>>([]);
  const [noticeClosed, setNoticeClosed] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("bbix_notice_closed") === "1";
  });

  useEffect(() => {
    (async () => {
      setLoadingServers(true);
      try {
        const res = await fetchServers();
        setServers(res.servers as ServerItem[]);
        setSmartSelect(res.smart_select_available);
      } catch (e) {
        toast.error("Could not load servers");
      } finally {
        setLoadingServers(false);
      }
    })();
  }, [fetchServers]);

  const hasFtp = useMemo(
    () => !!servers.find((s) => s.id === serverId)?.has_ftp,
    [servers, serverId],
  );

  useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const q = await quoteFn({ data: { speed, duration_days: duration, has_ftp: hasFtp } });
        if (!cancel) setCost(q.cost);
      } catch {
        if (!cancel) setCost(0);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [speed, duration, hasFtp, quoteFn]);

  useEffect(() => {
    if (!user) return;
    fetchMine().then((d) => setMine(d)).catch(() => {});
  }, [user, fetchMine]);

  const selectedServer = useMemo(
    () => servers.find((s) => s.id === serverId) ?? null,
    [servers, serverId],
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.match(/^[a-zA-Z0-9_-]{3,24}$/)) {
      toast.error("Username must be 3–24 chars (letters, numbers, _ or -)");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (cost <= 0) {
      toast.error("Please choose a speed and duration");
      return;
    }
    setSubmitting(true);
    try {
      const { useCart } = await import("@/lib/cart");
      useCart.getState().add({
        productId: null,
        name: `BBIX Bypass · ${speed} Mbps · ${duration}d${hasFtp ? " + FTP" : ""}`,
        price: cost,
        qty: 1,
        fulfillmentType: "bbix_proxy",
        customFields: {
          speed: `${speed} Mbps`,
          duration: `${duration} days`,
          server: selectedServer?.name ?? "Smart-select",
          ftp: hasFtp ? "Yes" : "No",
        },
        meta: {
          speed,
          duration_days: duration,
          has_ftp: hasFtp,
          server_id: serverId,
          username,
          password,
          tag: tag || null,
        },
      });
      toast.success("Added to cart");
      navigate({ to: "/checkout" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add to cart");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SiteLayout>
      <div className="mx-auto max-w-[1180px] px-4 py-10">
        {/* ISP Notice */}
        {!noticeClosed && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-amber-100">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <p className="text-sm leading-relaxed">
              প্রিয় গ্রাহক আপনাদের অবগতির জন্য জানানো যাচ্ছে যে, Dot, Amberit or Link3 এইসকল আইএসপি ব্যবহারকারীদের অনুরোধ করা হচ্ছে দয়া করে আপনার ওয়েবসাইট থেকে অর্ডার করবেন না।
            </p>
            <button
              type="button"
              onClick={() => {
                setNoticeClosed(true);
                localStorage.setItem("bbix_notice_closed", "1");
              }}
              className="ml-auto shrink-0 rounded-md p-1 text-amber-300 hover:bg-amber-500/20"
              aria-label="Close notice"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Hero */}
        <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-violet-700 via-purple-900 to-slate-950 p-8 text-white">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute -bottom-12 left-1/3 h-40 w-40 rounded-full bg-fuchsia-500/20 blur-3xl" />
          <div className="relative flex flex-wrap items-center gap-3 text-sm font-semibold uppercase tracking-widest text-primary">
            <Shield className="h-4 w-4" /> Bbix Bypass
          </div>
          <h1 className="relative mt-2 text-3xl font-bold sm:text-4xl">
            Build your own premium SOCKS5 proxy
          </h1>
          <p className="relative mt-2 max-w-2xl text-sm text-white/80">
            Pick a server, speed and duration. We provision your proxy automatically on our
            high-availability routers the moment your payment clears.
          </p>
          <div className="relative mt-5 flex flex-wrap gap-4 text-xs text-white/80">
            <span className="inline-flex items-center gap-1.5"><Zap className="h-3.5 w-3.5 text-yellow-300" /> Instant auto-delivery</span>
            <span className="inline-flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-emerald-300" /> Credentials hidden until paid</span>
            <span className="inline-flex items-center gap-1.5"><ServerIcon className="h-3.5 w-3.5 text-sky-300" /> Smart server selection</span>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* Configurator */}
          <form onSubmit={onSubmit} className="space-y-6 rounded-xl border border-border bg-card p-6">
            {/* Server */}
            <section>
              <Label icon={<ServerIcon className="h-4 w-4" />} title="Server" hint="Smart Select picks the best one for you" />
              <div className="grid gap-2 sm:grid-cols-2">
                {smartSelect && (
                  <ServerCard
                    active={serverId === null}
                    onClick={() => setServerId(null)}
                    title="⚡ Smart Select"
                    sub="Auto pick the best available router"
                    load="auto"
                  />
                )}
                {loadingServers ? (
                  <div className="col-span-full flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading servers…
                  </div>
                ) : (
                  servers.map((s) => (
                    <ServerCard
                      key={s.id}
                      active={serverId === s.id}
                      onClick={() => setServerId(s.id)}
                      title={s.name}
                      sub={`${s.speed} Mbps · ${s.has_ftp ? "FTP" : "SOCKS5"}`}
                      load={s.load}
                    />
                  ))
                )}
              </div>
            </section>

            {/* Speed */}
            <section>
              <Label icon={<Zap className="h-4 w-4" />} title="Speed (Mbps)" />
              <div className="flex flex-wrap gap-2">
                {SPEEDS.map((s) => (
                  <Chip key={s} active={speed === s} onClick={() => setSpeed(s)}>
                    {s} Mbps
                  </Chip>
                ))}
              </div>
            </section>

            {/* Duration */}
            <section>
              <Label icon={<RefreshCw className="h-4 w-4" />} title="Duration" />
              <div className="flex flex-wrap gap-2">
                {DURATIONS.map((d) => (
                  <Chip key={d.value} active={duration === d.value} onClick={() => setDuration(d.value)}>
                    {d.label}
                  </Chip>
                ))}
              </div>
            </section>

            {/* Creds */}
            <section className="grid gap-4 sm:grid-cols-2">
              <Field label="Proxy username">
                <div className="flex">
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full rounded-l-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setUsername("u_" + randomStr(8))}
                    className="rounded-r-md border border-l-0 border-border bg-muted/40 px-3 hover:bg-muted"
                    title="Generate"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </Field>
              <Field label="Proxy password">
                <div className="flex">
                  <input
                    type={showPwd ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-l-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="border-y border-border bg-muted/40 px-3 hover:bg-muted"
                    title="Show"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPassword(randomStr(14))}
                    className="rounded-r-md border border-l-0 border-border bg-muted/40 px-3 hover:bg-muted"
                    title="Generate"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </Field>
              <Field label="Tag (optional)">
                <input
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="e.g. project_alpha"
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </Field>
              <div className="rounded-md border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs text-emerald-300">
                <Shield className="mb-1 h-4 w-4" />
                Your credentials are stored encrypted and only shown to you after payment.
              </div>
            </section>
          </form>

          {/* Summary / Checkout */}
          <aside className="space-y-4">
            <div className="sticky top-24 rounded-xl border border-border bg-card p-6">
              <h2 className="text-lg font-bold">Order summary</h2>
              <dl className="mt-4 space-y-2 text-sm">
                <Row k="Server" v={selectedServer ? selectedServer.name : "Smart Select"} />
                <Row k="Speed" v={`${speed} Mbps`} />
                <Row k="Duration" v={`${duration} days`} />
                <Row k="Protocol" v="SOCKS5" />
              </dl>
              <div className="my-4 h-px bg-border" />
              {hasFtp && (
                <div className="mb-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  FTP server selected · +25৳ surcharge included
                </div>
              )}
              <div className="flex items-end justify-between">
                <span className="text-sm text-muted-foreground">Total</span>
                <span className="text-3xl font-bold text-emerald-400">
                  {cost}<span className="text-lg">৳</span>
                </span>
              </div>


              <button
                type="submit"
                onClick={onSubmit}
                disabled={submitting || cost <= 0}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary py-3 text-sm font-bold text-primary-foreground hover:brightness-110 disabled:opacity-50"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                Continue to payment
              </button>
              {!user && (
                <p className="mt-2 text-center text-xs text-amber-300">
                  You'll be asked to sign in first.
                </p>
              )}
            </div>

            {user && mine.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-4">
                <h3 className="mb-3 text-sm font-semibold">Recent orders</h3>
                <ul className="space-y-2 text-sm">
                  {mine.slice(0, 5).map((o) => (
                    <li key={o.id}>
                      <Link
                        to="/bbix-bypass/$id"
                        params={{ id: o.id }}
                        className="flex items-center justify-between rounded-md border border-border/60 bg-background/40 px-3 py-2 hover:border-primary/40"
                      >
                        <span className="font-mono text-xs text-muted-foreground">
                          #{o.id.slice(0, 8)}
                        </span>
                        <StatusBadge status={o.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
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

        {/* FAQ */}
        <section className="mt-12">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-foreground">Frequently Asked Questions</h2>
            <div className="mx-auto mt-4 h-px w-32 bg-border" />
          </div>
          <div className="mx-auto mt-8 max-w-3xl rounded-2xl border-2 border-primary/40 p-4 sm:p-6">
            <Accordion type="single" collapsible className="space-y-3">
              <AccordionItem value="q1" className="rounded-xl border border-border bg-[#161b22] px-5">
                <AccordionTrigger className="text-left text-base font-semibold text-foreground hover:no-underline">
                  BDIX Proxy Bypass কী?
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  Bdix Proxy Bypass এমন একটি পরিষেবা যা আপনাকে BDIX নেটওয়ার্ক সীমাবদ্ধতা উপেক্ষা করে উচ্চ গতিতে ইন্টারনেট সামগ্রী অ্যাক্সেস করতে দেয়। আমাদের প্রক্সি পরিষেবা SOCKS-5 সহ বিভিন্ন প্রোটোকল সমর্থন করে যা এটিকে সমস্ত ডিভাইস এবং অপারেটিং সিস্টেমের সাথে সামঞ্জস্যপূর্ণ করে তোলে।
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="q2" className="rounded-xl border border-border bg-[#161b22] px-5">
                <AccordionTrigger className="text-left text-base font-semibold text-foreground hover:no-underline">
                  আমি আপনার Proxy পরিষেবা কিভাবে ব্যবহার করতে পারি?
                </AccordionTrigger>
                <AccordionContent className="space-y-2 text-sm leading-relaxed text-muted-foreground">
                  <p>প্রক্সি কিনতে হলে আমাদের ওয়েবসাইটে খুব সহজেই আপনার পছন্দের প্যাকেজটি দেখতে ও কিনতে পারবেন। শুধু ওয়েবসাইটে প্রবেশ করে প্যাকেজ সিলেক্ট করে চেকআউট সম্পন্ন করুন।</p>
                  <p>পেমেন্ট সম্পন্ন হওয়ার সাথে সাথেই আপনার ইমেইলে প্রয়োজনীয় সব তথ্য পাঠিয়ে দেওয়া হবে। এছাড়াও, আপনার অ্যাকাউন্ট থাকলে লগইন করে Order সেকশন থেকে সম্পূর্ণ ডিটেইলস দেখতে পারবেন।</p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="q3" className="rounded-xl border border-border bg-[#161b22] px-5">
                <AccordionTrigger className="text-left text-base font-semibold text-foreground hover:no-underline">
                  আপনারা কোন Protocol সমর্থন করেন?
                </AccordionTrigger>
                <AccordionContent className="space-y-2 text-sm leading-relaxed text-muted-foreground">
                  <p>আমরা শুধুমাত্র SOCKS-5 প্রক্সি প্রদান করি। অন্য কোনো প্রোটোকল সমর্থন করা হয় না।</p>
                  <p>SOCKS-5 মোবাইল, পিসি ও ল্যাপটপসহ সকল ডিভাইসে মসৃণভাবে কাজ করে এবং বিভিন্ন অ্যাপ্লিকেশনের সাথে সহজে ব্যবহারযোগ্য।</p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="q4" className="rounded-xl border border-border bg-[#161b22] px-5">
                <AccordionTrigger className="text-left text-base font-semibold text-foreground hover:no-underline">
                  আমি একসাথে কতগুলি Device সংযোগ করতে পারি?
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  প্রতিটি প্রক্সি সাবস্ক্রিপশন একসাথে শুধুমাত্র একটি ডিভাইস সংযোগ করার অনুমতি দেয়। একাধিক ডিভাইস ব্যবহারের জন্য একাধিক সাবস্ক্রিপশন নিতে হবে।
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="q5" className="rounded-xl border border-border bg-[#161b22] px-5">
                <AccordionTrigger className="text-left text-base font-semibold text-foreground hover:no-underline">
                  আপনারা কোন Payment পদ্ধতি গ্রহণ করেন?
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  আমরা বিকাশ, নগদ, রকেট, উপায়, বিন্যান্স এবং ভিসা কার্ড গ্রহণ করি। সব পেমেন্ট দ্রুত, নিরাপদ এবং সহজ।
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="q6" className="rounded-xl border border-border bg-[#161b22] px-5">
                <AccordionTrigger className="text-left text-base font-semibold text-foreground hover:no-underline">
                  আপনাদের কি কোন Refund Policy আছে?
                </AccordionTrigger>
                <AccordionContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                  <p>প্রথমে আমরা যাচাই করব আপনার প্রক্সি ঠিকভাবে কাজ করছে কিনা। যদি প্রক্সি ঠিকভাবে কাজ করে, তাহলে রিফান্ড দেওয়া হবে না।</p>
                  <p>আপনার আসল BDIX স্পিড অনুযায়ী সর্বোচ্চ স্পিড পাওয়া যাবে। যেমন, BDIX স্পিড যদি ২০ Mbps হয়, তাহলে ১০০ Mbps প্যাকেজ নিলেও সর্বোচ্চ ২০ Mbps পাবেন।</p>
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                    <p className="font-semibold text-amber-300">বিশেষ নোট:</p>
                    <p className="mt-1">Dot, AmberIT এবং Link3 ISP ব্যবহারকারীদের অনুরোধ করা হচ্ছে আমাদের ওয়েবসাইট থেকে অর্ডার না করার জন্য।</p>
                    <p className="mt-1">এছাড়া IP Spike সমস্যাযুক্ত লাইনে কাঙ্ক্ষিত স্পিড পাওয়া যাবে না।</p>
                  </div>
                  <p>তবে, সবকিছু ঠিক থাকার পরেও যদি আমাদের সার্ভিস কাজ না করে, তাহলে অর্ডারের ২৪ ঘণ্টার মধ্যে সম্পূর্ণ রিফান্ড প্রদান করা হবে।</p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="q7" className="rounded-xl border border-border bg-[#161b22] px-5">
                <AccordionTrigger className="text-left text-base font-semibold text-foreground hover:no-underline">
                  আপনার Proxy পরিষেবা কতটা নির্ভরযোগ্য?
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  আমাদের প্রক্সি পরিষেবা অত্যন্ত নির্ভরযোগ্য, ৯৯.৯% আপটাইম গ্যারান্টি এবং ২৪/৭ প্রযুক্তিগত সহায়তা সহ। আমরা এন্টারপ্রাইজ-গ্রেড সার্ভার ব্যবহার করি যাতে স্থিতিশীল পারফরম্যান্স ও ন্যূনতম ডাউনটাইম নিশ্চিত হয়।
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </section>
      </div>
    </SiteLayout>
  );
}

function Label({ icon, title, hint }: { icon: React.ReactNode; title: string; hint?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
        {icon} {title}
      </h3>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
}

function Chip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
        active
          ? "border-primary bg-primary/15 text-primary"
          : "border-border bg-muted/30 text-foreground/80 hover:border-primary/40"
      }`}
    >
      {children}
    </button>
  );
}

function ServerCard({
  active,
  onClick,
  title,
  sub,
  load,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  sub: string;
  load: string;
}) {
  const loadColor =
    load === "low" ? "text-emerald-400" : load === "medium" ? "text-amber-300" : load === "auto" ? "text-primary" : "text-rose-400";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-between rounded-lg border p-3 text-left transition ${
        active
          ? "border-primary bg-primary/10"
          : "border-border bg-background/40 hover:border-primary/40"
      }`}
    >
      <div>
        <div className="text-sm font-semibold">{title}</div>
        <div className="text-xs text-muted-foreground">{sub}</div>
      </div>
      <span className={`text-xs font-bold uppercase tracking-wide ${loadColor}`}>{load}</span>
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="font-medium text-foreground">{v}</dd>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string; icon?: React.ReactNode }> = {
    pending_payment: { label: "Awaiting payment", cls: "bg-amber-500/15 text-amber-300" },
    paid: { label: "Provisioning…", cls: "bg-sky-500/15 text-sky-300" },
    delivered: { label: "Delivered", cls: "bg-emerald-500/15 text-emerald-300", icon: <CheckCircle2 className="h-3 w-3" /> },
    failed: { label: "Failed", cls: "bg-rose-500/15 text-rose-300" },
    cancelled: { label: "Cancelled", cls: "bg-slate-500/15 text-slate-300" },
  };
  const s = map[status] ?? { label: status, cls: "bg-muted text-muted-foreground" };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.cls}`}>
      {s.icon}
      {s.label}
    </span>
  );
}
