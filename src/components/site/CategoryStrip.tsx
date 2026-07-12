import { Link } from "@tanstack/react-router";
import { ArrowRight, Gamepad2, Gift, MonitorCog, Joystick, CreditCard, Smartphone, Wifi, Megaphone, Package } from "lucide-react";
import { useStoreCategories } from "@/hooks/use-store-categories";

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


export function CategoryStrip() {
  const { topCategories } = useStoreCategories();

  return (
    <section>
      <div className="mb-5 flex items-end justify-between">
        <h2 className="text-lg font-semibold tracking-tight sm:text-xl">Category</h2>
        <Link
          to="/categories"
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground hover:brightness-110"
        >
          View All <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {topCategories.map((c) => {
          const s = styleBySlug[c.slug] ?? { icon: Package, bg: "bg-gradient-to-br from-primary/60 to-primary/30", ring: "hover:shadow-primary/40", iconColor: "text-white/85" };
          const Icon = s.icon;
          const directTo = c.slug === "bbix-bypass" ? "/bbix-bypass" : c.slug === "smm" ? "/smm" : null;
          const linkProps = directTo
            ? { to: directTo as string }
            : { to: "/category/$slug" as const, params: { slug: c.slug } };
          return (
            <Link
              key={c.id}
              {...(linkProps as any)}
              className={`group relative flex h-24 items-end overflow-hidden rounded-xl p-4 shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl ${s.bg} ${s.ring}`}
            >
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-white/5" />
              <Icon className={`absolute right-3 top-3 h-10 w-10 ${s.iconColor} transition group-hover:scale-110`} />
              <span className="relative text-sm font-bold uppercase tracking-wide text-white drop-shadow">
                {c.name}
              </span>
            </Link>
          );

        })}
      </div>
    </section>
  );
}

