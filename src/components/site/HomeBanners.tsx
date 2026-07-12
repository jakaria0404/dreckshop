import { ArrowRight } from "lucide-react";

export function HomeBanners() {
  return (
    <section className="grid gap-3 sm:gap-4 md:grid-cols-3">
      {/* Big left banner */}
      <div className="relative md:col-span-2 overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-900 via-purple-900 to-rose-900 p-6 sm:p-8 min-h-[220px] sm:min-h-[280px] md:min-h-[360px]">
        <div className="relative z-10 max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Limited time</p>
          <h2 className="mt-2 text-2xl font-extrabold leading-tight text-white sm:text-3xl md:text-4xl">
            Buy Digital Products,<br />Instantly Delivered.
          </h2>
          <p className="mt-3 text-sm text-white/70">
            Games, subscriptions, top-ups & licenses — all in one shop.
          </p>
          <button className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110">
            Shop Now <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        <div className="pointer-events-none absolute -right-10 -bottom-10 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
        <div className="pointer-events-none absolute right-8 top-8 h-40 w-40 rounded-full bg-fuchsia-500/20 blur-3xl" />
      </div>


      {/* Two stacked banners on the right */}
      <div className="grid grid-rows-2 gap-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-600 via-orange-700 to-rose-800 p-5 min-h-[140px]">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-white/80">Top Up</p>
          <h3 className="mt-1 text-lg font-bold text-white">Mobile Game Top-Ups</h3>
          <p className="mt-1 text-xs text-white/70">PUBG · FreeFire · Valorant</p>
          <div className="pointer-events-none absolute -right-4 -top-4 h-28 w-28 rounded-full bg-white/10 blur-2xl" />
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-teal-800 to-slate-900 p-5 min-h-[140px]">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-white/80">New</p>
          <h3 className="mt-1 text-lg font-bold text-white">Software License Keys</h3>
          <p className="mt-1 text-xs text-white/70">Windows · Office · IDM</p>
          <div className="pointer-events-none absolute -right-4 -bottom-4 h-28 w-28 rounded-full bg-emerald-300/15 blur-2xl" />
        </div>
      </div>
    </section>
  );
}
