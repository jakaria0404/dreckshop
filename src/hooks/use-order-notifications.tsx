import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

// Plays a short tone using the WebAudio API — no asset needed.
function ding() {
  try {
    const Ctx = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(880, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.15);
    g.gain.setValueAtTime(0.001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.7);
  } catch {
    /* sound is best-effort */
  }
}

export function useOrderNotifications(enabled: boolean) {
  const mounted = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    // Skip the first event burst that happens on initial subscribe in some envs
    mounted.current = true;

    const ch = supabase
      .channel("admin-new-orders")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "orders" },
        (payload) => {
          const row: any = payload.new;
          ding();
          toast.success(`New order · #${row.order_number}`, {
            description: `${row.customer_name ?? row.customer_email ?? "Guest"} · ${row.total}৳`,
            duration: 8000,
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(ch);
    };
  }, [enabled]);
}
