import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Loader2, Search, Sparkles, AlertCircle, CheckCircle2,
  Send, Facebook, Music2, MessageCircle, Youtube, Instagram, Twitter,
  Twitch, Globe, Plus, LayoutGrid,
} from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import {
  listSmmServices,
  createSmmOrder,
  calcSmmPrice,
  type SmmService,
} from "@/lib/smm.functions";

export const Route = createFileRoute("/smm")({
  head: () => ({
    meta: [
      { title: "SMM Services — Followers, Likes, Views | Dreck Shop" },
      {
        name: "description",
        content:
          "Order real social media marketing services: followers, likes, comments, views across Facebook, Instagram, TikTok, YouTube, Telegram and more. Pay in BDT from your wallet.",
      },
    ],
  }),
  component: SmmPage,
});

/* -------- Platform definitions (icon + colors + keyword matchers) -------- */
type PlatformDef = {
  key: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  iconClass: string;
  match: (cat: string, name: string) => boolean;
};

const PLATFORMS: PlatformDef[] = [
  { key: "all", label: "All", Icon: LayoutGrid, iconClass: "text-black",
    match: () => true },
  { key: "telegram", label: "Telegram", Icon: Send, iconClass: "text-sky-500",
    match: (c, n) => /telegram/i.test(c + n) },
  { key: "facebook", label: "Facebook", Icon: Facebook, iconClass: "text-blue-600",
    match: (c, n) => /facebook|fb /i.test(c + " " + n) },
  { key: "spotify", label: "Spotify", Icon: Music2, iconClass: "text-emerald-500",
    match: (c, n) => /spotify/i.test(c + n) },
  { key: "whatsapp", label: "WhatsApp", Icon: MessageCircle, iconClass: "text-emerald-500",
    match: (c, n) => /whatsapp/i.test(c + n) },
  { key: "tiktok", label: "TikTok", Icon: Music2, iconClass: "text-black",
    match: (c, n) => /tik\s?tok|tiktok/i.test(c + n) },
  { key: "twitter", label: "Twitter / X", Icon: Twitter, iconClass: "text-black",
    match: (c, n) => /\btwitter\b|\b(x)\b\s|x\s*\(twitter|^x -/i.test(c + " " + n) },
  { key: "youtube", label: "YouTube", Icon: Youtube, iconClass: "text-red-600",
    match: (c, n) => /youtube|yt /i.test(c + " " + n) },
  { key: "instagram", label: "Instagram", Icon: Instagram, iconClass: "text-pink-500",
    match: (c, n) => /instagram|insta/i.test(c + n) },
  { key: "traffic", label: "Traffic", Icon: Globe, iconClass: "text-sky-500",
    match: (c, n) => /traffic|visitor|website/i.test(c + n) },
  { key: "twitch", label: "Twitch", Icon: Twitch, iconClass: "text-purple-500",
    match: (c, n) => /twitch/i.test(c + n) },
];

function detectPlatform(cat: string, name: string): string {
  for (const p of PLATFORMS) {
    if (p.key === "all") continue;
    if (p.match(cat, name)) return p.key;
  }
  return "other";
}

function SmmPage() {
  const { user } = useAuth();
  const fetchServices = useServerFn(listSmmServices);
  const placeOrder = useServerFn(createSmmOrder);

  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState<SmmService[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState<string>("all");
  const [selected, setSelected] = useState<SmmService | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const r = await fetchServices();
      setServices(r.services);
      setError(r.error);
      setLoading(false);
    })();
  }, [fetchServices]);

  // Precompute platform per service
  const tagged = useMemo(
    () => services.map((s) => ({ s, p: detectPlatform(s.category, s.name) })),
    [services],
  );

  // Count per platform (for "Other" visibility)
  const hasOther = useMemo(() => tagged.some((t) => t.p === "other"), [tagged]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tagged
      .filter(({ p }) => platform === "all" || p === platform)
      .filter(({ s }) =>
        !q || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q),
      )
      .map((t) => t.s);
  }, [tagged, query, platform]);

  const allPlatforms = useMemo(
    () => (hasOther ? [...PLATFORMS, { key: "other", label: "Other", Icon: Plus, iconClass: "text-slate-500", match: () => false } as PlatformDef] : PLATFORMS),
    [hasOther],
  );

  return (
    <SiteLayout>
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold text-white">SMM Services</h1>
          <p className="text-sm text-white/60 mt-1">
            Followers, likes, views, comments & more — auto-start, refill supported. Pay in BDT from your wallet.
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            <AlertCircle className="h-4 w-4" /> {error}
          </div>
        )}

        {/* Platform pill grid (matches reference design) */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {allPlatforms.map((p) => {
            const active = platform === p.key;
            const Icon = p.Icon;
            return (
              <button
                key={p.key}
                onClick={() => setPlatform(p.key)}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition shadow-sm ${
                  active
                    ? "bg-yellow-400 text-black shadow-yellow-400/30 shadow-lg"
                    : "bg-white text-slate-800 hover:bg-slate-100"
                }`}
              >
                <span className={`flex h-7 w-7 items-center justify-center rounded-full ${active ? "bg-black/10" : "bg-slate-100"}`}>
                  <Icon className={`h-4 w-4 ${active ? "text-black" : p.iconClass}`} />
                </span>
                <span className="truncate">{p.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div>
            <div className="mb-4 relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search service (Instagram followers, TikTok views, …)"
                className="pl-9 bg-white/5 border-white/10 text-white"
              />
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-20 text-white/60">
                <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading services…
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-lg border border-white/10 bg-white/5 p-10 text-center text-white/60">
                No services match.
              </div>
            ) : (
              <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
                {filtered.slice(0, 300).map((s) => {
                  const active = selected?.service === s.service;
                  return (
                    <button
                      key={s.service}
                      onClick={() => setSelected(s)}
                      className={`w-full text-left rounded-lg border p-3 transition ${
                        active
                          ? "border-yellow-400 bg-yellow-400/5"
                          : "border-white/10 bg-white/5 hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs text-white/50">#{s.service} · {s.category}</div>
                          <div className="text-sm font-medium text-white truncate">{s.name}</div>
                          <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-white/60">
                            <Badge variant="secondary" className="bg-white/10 text-white/80">{s.type}</Badge>
                            <span>Min {Number(s.min).toLocaleString()}</span>
                            <span>Max {Number(s.max).toLocaleString()}</span>
                            {s.refill && <span className="text-emerald-300">Refill</span>}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-[11px] text-white/40">Rate / 1000</div>
                          <div className="text-yellow-300 font-semibold">
                            ৳{calcSmmPrice(Number(s.rate), 1000)}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <OrderPanel
            service={selected}
            user={user}
            onOrder={async (qty, link) => {
              if (!user) {
                toast.error("Please sign in first");
                return;
              }
              if (!selected) return;
              try {
                const r = await placeOrder({
                  data: { service_id: selected.service, link, quantity: qty },
                });
                toast.success(`Order placed! ID #${r.provider_order_id} · ৳${r.cost} deducted.`);
              } catch (e: any) {
                toast.error(e?.message ?? "Order failed");
              }
            }}
          />
        </div>

        <ServiceRules />
      </div>
    </SiteLayout>
  );
}

function ServiceRules() {
  const specs = [
    { k: "Start", v: "Instant" },
    { k: "Speed", v: "Per Day" },
    { k: "Quality", v: "Real / High Quality" },
    { k: "Drop Ratio", v: "Low Drop" },
    { k: "Delivery Time", v: "24 – 72 hours" },
    { k: "Refill Button", v: "❌ No" },
    { k: "Cancel Button", v: "❌ No" },
    { k: "Link Type", v: "Public Video / Profile Link" },
  ];
  const rules = [
    "একই লিঙ্কে একসাথে একাধিক অর্ডার দিবেন না — duplicate / overlap হলে অর্ডার fail হতে পারে।",
    "ভুল লিঙ্ক দিলে কোনো রিফান্ড দেওয়া হবে না, তাই অর্ডার করার আগে লিঙ্ক ভালোভাবে চেক করুন।",
    "অর্ডার চলাকালীন account / video / page কে private করবেন না, username পরিবর্তন করবেন না বা ডিলিট করবেন না।",
    "Start এর পরে quantity পরিবর্তন করা যাবে না — তাই কোয়ান্টিটি সাবমিটের আগে নিশ্চিত হয়ে নিন।",
    "Server / Provider আপডেটের সময়ে delivery সাময়িকভাবে slow হতে পারে — ধৈর্য রাখুন।",
    "Drop হলে refill নেই; তবে delivery সম্পূর্ণ না হলে ৭২ ঘন্টা পরে সাপোর্টে অভিযোগ করুন।",
    "Fake engagement / bot detection হলে platform এর তরফ থেকে drop হলে আমরা দায়ী নই।",
    "একই service একসাথে অন্য panel থেকে নিলে count mismatch হতে পারে — এটি আমাদের scope এর বাইরে।",
    "Payment confirm হলে অর্ডার ক্যান্সেল হবে না, তাই বিস্তারিত পড়ে অর্ডার করুন।",
    "যেকোনো সমস্যায় Order ID সহ আমাদের সাপোর্টে যোগাযোগ করুন — দ্রুত সমাধান পাবেন।",
  ];

  return (
    <div className="mt-8 rounded-2xl border border-yellow-400/20 bg-gradient-to-br from-yellow-400/5 via-white/5 to-transparent p-6">
      <div className="mb-4 flex items-center gap-2">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-yellow-400/20 text-yellow-300">⚠</span>
        <h2 className="text-lg font-bold text-white">Important — Service Information & Rules</h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {specs.map((s) => (
          <div key={s.k} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2">
            <div className="text-[11px] uppercase tracking-wide text-white/40">{s.k}</div>
            <div className="text-sm font-semibold text-white">{s.v}</div>
          </div>
        ))}
      </div>

      <div className="mt-5">
        <h3 className="mb-2 text-sm font-semibold text-yellow-300">📌 অর্ডার করার আগে অবশ্যই পড়ুন</h3>
        <ul className="space-y-2">
          {rules.map((r, i) => (
            <li key={i} className="flex gap-2 text-sm text-white/80">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-yellow-400" />
              <span>{r}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
        ⚠ <strong>Refund Policy:</strong> ভুল লিঙ্ক, private/deleted content, কিংবা platform এর নিজস্ব restriction এর কারণে অর্ডার fail হলে রিফান্ড দেওয়া হবে না। Wallet থেকে কাটা টাকা ফেরত পেতে হলে অর্ডার অবশ্যই আমাদের system এ "failed" হিসেবে mark হতে হবে — যা auto refund হয়ে যায়।
      </div>
    </div>
  );
}

function OrderPanel({
  service,
  user,
  onOrder,
}: {
  service: SmmService | null;
  user: any;
  onOrder: (qty: number, link: string) => Promise<void>;
}) {
  // Quantity starts empty; user must enter it (per spec).
  const [qtyStr, setQtyStr] = useState<string>("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);

  // Reset when service changes
  useEffect(() => {
    setQtyStr("");
    setLink("");
  }, [service?.service]);

  const min = Number(service?.min ?? 0);
  const max = Number(service?.max ?? 0);
  const qty = Number(qtyStr);
  const hasQty = qtyStr.trim() !== "" && Number.isFinite(qty) && qty > 0;

  let qtyError: string | null = null;
  if (service && hasQty) {
    if (qty < min) qtyError = `Minimum quantity is ${min.toLocaleString()}. You cannot order below this.`;
    else if (qty > max) qtyError = `Maximum quantity is ${max.toLocaleString()}. You cannot order above this.`;
  }

  const price = service && hasQty && !qtyError ? calcSmmPrice(Number(service.rate), qty) : 0;
  const ok = !!service && hasQty && !qtyError && /^https?:\/\//i.test(link);

  return (
    <Card className="sticky top-24 border-white/10 bg-white/5 p-5 h-fit">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="h-4 w-4 text-yellow-400" />
        <h2 className="font-semibold text-white">Place Order</h2>
      </div>

      {!service ? (
        <p className="text-sm text-white/60">Select a service on the left to continue.</p>
      ) : (
        <div className="space-y-3">
          <div>
            <div className="text-xs text-white/50 mb-1">Service</div>
            <div className="text-sm text-white">{service.name}</div>
            <div className="text-[11px] text-white/40">{service.category}</div>
          </div>
          <div>
            <label className="text-xs text-white/60">Link</label>
            <Input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://..."
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div>
            <label className="text-xs text-white/60">
              Quantity <span className="text-white/40">(min {min.toLocaleString()} · max {max.toLocaleString()})</span>
            </label>
            <Input
              type="number"
              inputMode="numeric"
              min={min}
              max={max}
              value={qtyStr}
              onChange={(e) => setQtyStr(e.target.value)}
              placeholder={`Enter quantity (e.g. ${min.toLocaleString()})`}
              className="bg-white/5 border-white/10 text-white"
            />
            {qtyError && (
              <div className="mt-1 flex items-start gap-1.5 text-[11px] text-red-300">
                <AlertCircle className="h-3 w-3 mt-0.5 shrink-0" /> {qtyError}
              </div>
            )}
          </div>
          <div className="rounded-lg border border-white/10 bg-black/40 p-3">
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Price</span>
              <span className="font-bold text-yellow-300">
                {hasQty && !qtyError ? `৳${price}` : "—"}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-white/40">
              Final price is calculated from your quantity. Paid from wallet · BDT.
            </div>
          </div>
          {!user ? (
            <Button asChild className="w-full bg-yellow-400 text-black hover:bg-yellow-300">
              <Link to="/auth">Sign in to order</Link>
            </Button>
          ) : (
            <Button
              disabled={!ok || busy}
              onClick={async () => {
                setBusy(true);
                await onOrder(qty, link);
                setBusy(false);
              }}
              className="w-full bg-yellow-400 text-black hover:bg-yellow-300"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : (
                <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Pay & Order</span>
              )}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
