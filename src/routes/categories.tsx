import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useStoreCategories } from "@/hooks/use-store-categories";
import {
  ArrowRight,
  Gamepad2,
  Gift,
  MonitorCog,
  Joystick,
  CreditCard,
  Smartphone,
  Wifi,
  Megaphone,
  Package,
} from "lucide-react";

const styleBySlug: Record<string, { icon: any; bg: string; ring: string; iconColor: string }> = {
  games: { icon: Gamepad2, bg: "bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-700", ring: "hover:shadow-purple-500/40", iconColor: "text-white/85" },
  subscription: { icon: Joystick, bg: "bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-600", ring: "hover:shadow-blue-500/40", iconColor: "text-white/85" },
  software: { icon: MonitorCog, bg: "bg-gradient-to-br from-sky-600 via-cyan-600 to-teal-600", ring: "hover:shadow-cyan-500/40", iconColor: "text-white/85" },
  "top-up": { icon: CreditCard, bg: "bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700", ring: "hover:shadow-indigo-500/40", iconColor: "text-white/85" },
  "gift-card": { icon: Gift, bg: "bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700", ring: "hover:shadow-emerald-500/40", iconColor: "text-white/85" },
  gadgets: { icon: Smartphone, bg: "bg-gradient-to-br from-fuchsia-600 via-pink-600 to-rose-600", ring: "hover:shadow-pink-500/40", iconColor: "text-white/85" },
  "bbix-bypass": { icon: Wifi, bg: "bg-gradient-to-br from-cyan-500 via-sky-600 to-blue-700", ring: "hover:shadow-sky-500/40", iconColor: "text-white/85" },
  smm: { icon: Megaphone, bg: "bg-gradient-to-br from-orange-500 via-rose-600 to-pink-700", ring: "hover:shadow-rose-500/40", iconColor: "text-white/85" },
};

export const Route = createFileRoute("/categories")({
  head: () => ({
    meta: [
      { title: "All Categories — Dreck Shop" },
      { name: "description", content: "Browse all product categories at Dreck Shop." },
    ],
  }),
  component: CategoriesPage,
});

function CategoriesPage() {
  const { topCategories } = useStoreCategories();

  return (
    <SiteLayout>
      <div className="mx-auto max-w-[1280px] px-4 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">All Categories</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Explore everything Dreck Shop has to offer.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {topCategories.map((c) => {
            const s =
              styleBySlug[c.slug] ?? {
                icon: Package,
                bg: "bg-gradient-to-br from-primary/60 to-primary/30",
                ring: "hover:shadow-primary/40",
                iconColor: "text-white/85",
              };
            const Icon = s.icon;
            const directTo = c.slug === "bbix-bypass" ? "/bbix-bypass" : c.slug === "smm" ? "/smm" : null;
            const linkProps = directTo
              ? { to: directTo as string }
              : { to: "/category/$slug" as const, params: { slug: c.slug } };
            return (
              <Link
                key={c.id}
                {...(linkProps as any)}
                className={`group relative flex h-28 items-end overflow-hidden rounded-xl p-5 shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl ${s.bg} ${s.ring}`}
              >
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-white/5" />
                <Icon
                  className={`absolute right-4 top-4 h-12 w-12 ${s.iconColor} transition group-hover:scale-110`}
                />
                <div className="relative flex w-full items-center justify-between">
                  <span className="text-sm font-bold uppercase tracking-wide text-white drop-shadow">
                    {c.name}
                  </span>
                  <ArrowRight className="h-4 w-4 text-white/70 transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            );

          })}
        </div>
      </div>
    </SiteLayout>
  );
}
