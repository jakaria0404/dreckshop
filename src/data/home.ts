// Mock data for the locked PDF homepage layout.
// Real catalog wires in Phase 3 — keep names/numbers identical to PDF.

import type { CurrencyCode } from "@/hooks/use-locale";

export type PriceEntry = { price: number; original?: number };
// Admin sets a separate price/original per currency on each product.
// If a currency entry is missing, UI falls back to the BDT base price.
export type PriceMap = Partial<Record<CurrencyCode, PriceEntry>>;

export type Product = {
  id: string;
  title: string;
  price: number;          // base/default sale price in BDT (fallback)
  original?: number;      // base original price
  discount?: number;      // % discount
  gradient: string;       // tailwind gradient class for placeholder art
  badge?: string;         // small inner label, e.g. "GAME PASS"
  prices?: PriceMap;      // per-currency overrides (admin-set, no auto-conversion)
  isNew?: boolean;        // shown under "Featured" tab — new arrival
  salesCount?: number;    // total purchases — drives "Top Rated" auto-ranking
  createdAt?: string;     // ISO date, also used to order Featured
};

const g = (a: string, b: string) => `bg-gradient-to-br ${a} ${b}`;

const grads = {
  red:    g("from-rose-700",   "to-rose-950"),
  orange: g("from-orange-600", "to-amber-900"),
  green:  g("from-emerald-600","to-emerald-950"),
  blue:   g("from-sky-700",    "to-indigo-950"),
  purple: g("from-violet-600", "to-fuchsia-950"),
  yellow: g("from-amber-500",  "to-orange-800"),
  pink:   g("from-pink-600",   "to-rose-900"),
  teal:   g("from-teal-600",   "to-cyan-950"),
  slate:  g("from-slate-700",  "to-slate-950"),
  cyan:   g("from-cyan-500",   "to-blue-900"),
};

let productSequence = 0;
const make = (title: string, gradient: string, badge?: string): Product => {
  productSequence += 1;
  return {
    id: `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${productSequence}`,
    title,
    price: 2300,
    original: 3499,
    discount: 20,
    gradient,
    badge,
  };
};


export const specialOffers: Product[] = [
  make("Pragmata – Offline", grads.red, "MONSTER"),
  make("Pragmata – Offline", grads.purple, "X"),
  make("Pragmata – Offline", grads.green, "GAME PASS"),
  make("Pragmata – Offline", grads.orange, "MONSTER"),
  make("Pragmata – Offline", grads.blue, "MONSTER"),
  make("Pragmata – Offline", grads.slate, "GAME PASS"),
  make("Pragmata – Offline", grads.green, "MONSTER"),
  make("Pragmata – Offline", grads.red, "X"),
];

export const featuredSpecial = make("Pragmata – Offline", grads.green, "GAME PASS");

export const pcGames: Product[] = [
  make("Xbox Game Pass", grads.green, "GAME PASS"),
  make("Netflix Subscription", grads.red, "N"),
  make("Xbox Game Pass", grads.slate, "GAME PASS"),
  make("Xbox Game Pass", grads.teal, "STRAY"),
];

export const gameTopUp: Product[] = [
  make("Lords Mobile Top Up", grads.yellow),
  make("Fortnite V-Bucks", grads.blue),
  make("Valorant VP Indonesia", grads.red),
  make("Fortnite Crew Pack", grads.orange),
  make("Valorant VP Philippines", grads.pink),
];

export const recommended: Product[] = [
  make("Minecraft Experience…", grads.green),
  make("Minecraft Experience…", grads.teal),
  make("Minecraft Experience…", grads.cyan),
  make("Minecraft Experience…", grads.purple),
];

export const subscriptions: Product[] = [
  make("Prime video Personal", grads.cyan, "prime"),
  make("Xbox Game Pass", grads.green, "GAME PASS"),
  make("ChatGPT Premium", grads.slate),
  make("CapCut Pro Subscription", grads.purple),
  make("Discord Boost Server", grads.blue),
];

export const softwares: Product[] = [
  make("Elementor PRO", grads.pink),
  make("IDM Official Lifetime", grads.yellow),
  make("License Manager", grads.slate),
  make("Truecaller Premium Gold", grads.blue),
  make("Windows 11 License Key", grads.cyan),
];

export const giftCards: Product[] = [
  make("Garena Shell BD/SG", grads.red),
  make("iTunes Gift Cards", grads.slate),
  make("Xbox Gift Card", grads.green),
  make("Razer Gold PIN (USA)", grads.yellow),
  make("PlayStation Gift Cards", grads.blue),
];

export const smm: Product[] = [
  make("Instagram – Followers", grads.pink),
  make("Facebook Reels Service", grads.blue),
  make("TikTok – Followers", grads.slate),
  make("CapCut Pro Subscription", grads.purple),
  make("Instagram – Likes", grads.red),
];

export const bundleItems: Product[] = [
  make("Prime video Personal", grads.cyan, "prime"),
  make("Prime video Personal", grads.cyan, "prime"),
  make("Prime video Personal", grads.cyan, "prime"),
];

export const allProducts: Product[] = Array.from(
  new Map(
    [
      featuredSpecial,
      ...specialOffers,
      ...pcGames,
      ...gameTopUp,
      ...recommended,
      ...subscriptions,
      ...softwares,
      ...giftCards,
      ...smm,
      ...bundleItems,
    ].map((product) => [product.id, product]),
  ).values(),
);

export const categories = [
  { label: "Games",             slug: "games",            gradient: g("from-violet-600","to-purple-900") },
  { label: "Top Up",            slug: "top-up",           gradient: g("from-blue-700",  "to-indigo-950") },
  { label: "Gift Card",         slug: "gift-card",        gradient: g("from-emerald-500","to-teal-800") },
  { label: "Software",          slug: "software",         gradient: g("from-purple-700","to-violet-950") },
];

export const reviews = [
  {
    source: "FACEBOOK REVIEWS",
    name: "Rashdul Khan",
    text: "Excellent service! Got my GTA V key in under 2 minutes. Worked perfectly. Highly recommended!",
    rating: 5,
    meta: "facebook",
  },
  {
    source: "TRUSTPILOT REVIEWS",
    name: "Sakibr Rahman",
    text: "Top-notch service. Bought a Steam gift card and it arrived in seconds. Will definitely come back!",
    rating: 4.9,
    meta: "Based on 1200+ reviews",
  },
  {
    source: "WEBSITE REVIEWS",
    name: "Nasrin Jahan",
    text: "Got Spotify Premium at half the normal price. Activated within minutes. Amazing!",
    rating: 4.9,
    meta: "Based on 800+ ratings",
  },
];
