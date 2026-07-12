import { useEffect, useState } from "react";

function calc(target: number) {
  const diff = Math.max(0, target - Date.now());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return { days, hours, mins };
}

export function CountdownBanner() {
  const target = useState(() => Date.now() + 4 * 86400000 + 14 * 3600000 + 5 * 60000)[0];
  const [t, setT] = useState(() => calc(target));

  useEffect(() => {
    const id = setInterval(() => setT(calc(target)), 60_000);
    return () => clearInterval(id);
  }, [target]);

  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-950 via-purple-950 to-rose-950 p-5 sm:p-8">
      <div className="relative z-10 flex flex-col items-center justify-between gap-5 text-center md:flex-row md:text-left">
        <div className="hidden h-32 w-32 shrink-0 rounded-xl bg-gradient-to-br from-sky-500/30 to-fuchsia-600/30 md:block" />
        <div className="flex-1">
          <h3 className="text-lg font-extrabold uppercase tracking-wide text-white sm:text-xl md:text-2xl">
            Mejores Ofertas De La Semana
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-xs text-white/70 sm:text-sm md:mx-0">
            Encuentra las mejores ofertas de la semana, ofertas descuentos, precios agradables y
            bonificaciones agradables.
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <TimeBox value={String(t.days).padStart(2, "0")} label="Days" />
          <TimeBox value={String(t.hours).padStart(2, "0")} label="Hours" />
          <TimeBox value={String(t.mins).padStart(2, "0")} label="Minute" />
        </div>
      </div>
      <div className="pointer-events-none absolute -left-10 -top-10 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-10 -bottom-10 h-48 w-48 rounded-full bg-fuchsia-500/10 blur-3xl" />
    </section>
  );
}

function TimeBox({ value, label }: { value: string; label: string }) {
  return (
    <div className="grid h-14 w-14 place-items-center rounded-lg bg-black/40 text-white sm:h-16 sm:w-16">
      <span className="text-lg font-black leading-none sm:text-xl">{value}</span>
      <span className="text-[10px] uppercase tracking-widest text-white/60">{label}</span>
    </div>
  );
}
