import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const XRORX_BASE = "https://api.xrorx.com/api/public/v1";

function xrorxHeaders() {
  const key = process.env.XRORX_API_KEY;
  if (!key) throw new Error("XRORX_API_KEY not configured on the server");
  return {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  } as Record<string, string>;
}

// Price table (BDT) — exact anchor prices per speed at 7 / 30 / 365 days.
// Other durations are linearly interpolated between the nearest anchors.
// FTP-enabled servers add a flat surcharge.
const FTP_SURCHARGE = 25;
const PRICE_TABLE: Record<number, Record<7 | 30 | 365, number>> = {
  20:  { 7: 35,  30: 50,   365: 520 },
  30:  { 7: 60,  30: 70,   365: 734 },
  40:  { 7: 70,  30: 90,   365: 950 },
  50:  { 7: 80,  30: 150,  365: 1070 },
  60:  { 7: 100, 30: 160,  365: 1340 },
  100: { 7: 130, 30: 170,  365: 1630 },
  200: { 7: 190, 30: 320,  365: 3000 },
};

function calcCost(speed: number, durationDays: number, hasFtp = false) {
  const speeds = Object.keys(PRICE_TABLE).map(Number).sort((a, b) => a - b);
  const matched = PRICE_TABLE[speed]
    ? speed
    : speeds.find((s) => s >= speed) ?? speeds[speeds.length - 1];
  const row = PRICE_TABLE[matched];

  const d = Math.max(1, durationDays);
  let base: number;
  if (d <= 7) {
    base = (row[7] * d) / 7;
  } else if (d >= 365) {
    base = (row[365] * d) / 365;
  } else {
    const [lo, hi] = d <= 30 ? ([7, 30] as const) : ([30, 365] as const);
    const t = (d - lo) / (hi - lo);
    base = row[lo] + (row[hi] - row[lo]) * t;
  }
  return Math.round(base) + (hasFtp ? FTP_SURCHARGE : 0);
}


// Random secure secret (8 chars)
function randomToken(len = 10) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789abcdefghjkmnpqrstuvwxyz";
  let out = "";
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  for (let i = 0; i < len; i++) out += alphabet[buf[i] % alphabet.length];
  return out;
}

/* -------------------- Servers -------------------- */
export const listBbixServers = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const res = await fetch(`${XRORX_BASE}/servers`, { headers: xrorxHeaders() });
    if (!res.ok) {
      return { servers: [], smart_select_available: true, error: `XRORX /servers ${res.status}` };
    }
    const data = (await res.json()) as {
      servers?: Array<{ id: number; name: string; speed: number; load: string; has_ftp: boolean; available: boolean }>;
      smart_select_available?: boolean;
    };
    return {
      servers: data.servers ?? [],
      smart_select_available: data.smart_select_available ?? true,
      error: null as string | null,
    };
  } catch (e: any) {
    return {
      servers: [],
      smart_select_available: true,
      error: `XRORX unreachable: ${e?.message ?? "fetch failed"}`,
    };
  }
});


/* -------------------- Account -------------------- */
export const getBbixAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // Only owner/admin can see reseller balance
    const { data: roles } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    const hasStaff = (roles ?? []).some((r) => r.role === "admin" || r.role === "owner");
    if (!hasStaff) throw new Error("Forbidden");

    const res = await fetch(`${XRORX_BASE}/account`, { headers: xrorxHeaders() });
    if (!res.ok) throw new Error(`XRORX /account ${res.status}`);
    return await res.json();
  });

/* -------------------- Quote / preview -------------------- */
export const quoteBbixProxy = createServerFn({ method: "POST" })
  .inputValidator((input: { speed: number; duration_days: number; has_ftp?: boolean }) => {
    const speed = Math.max(10, Math.min(1000, Number(input.speed) || 100));
    const duration = Math.max(1, Math.min(365, Number(input.duration_days) || 30));
    return { speed, duration_days: duration, has_ftp: !!input.has_ftp };
  })
  .handler(async ({ data }) => {
    return { cost: calcCost(data.speed, data.duration_days, data.has_ftp), currency: "BDT" };
  });

/* -------------------- Create order (pending payment) -------------------- */
export const createBbixOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      speed: number;
      duration_days: number;
      server_id: number | null;
      custom_username?: string | null;
      custom_password?: string | null;
      tag?: string | null;
      has_ftp?: boolean;
    }) => {
      const speed = Math.max(10, Math.min(1000, Number(input.speed) || 100));
      const duration = Math.max(1, Math.min(365, Number(input.duration_days) || 30));
      const server_id = input.server_id == null ? null : Number(input.server_id) || null;
      const username =
        (input.custom_username || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) ||
        `u_${randomToken(8).toLowerCase()}`;
      const password = (input.custom_password || "").slice(0, 48) || randomToken(14);
      const tag = (input.tag || "").slice(0, 64) || null;
      return { speed, duration_days: duration, server_id, username, password, tag, has_ftp: !!input.has_ftp };
    },
  )
  .handler(async ({ data, context }) => {
    const cost = calcCost(data.speed, data.duration_days, data.has_ftp);

    const { data: row, error } = await context.supabase
      .from("bbix_orders")
      .insert({
        user_id: context.userId,
        server_id: data.server_id,
        speed: data.speed,
        duration_days: data.duration_days,
        username: data.username,
        password: data.password,
        tag: data.tag,
        cost,
        currency: "BDT",
        status: "pending_payment",
      })
      .select("id")
      .single();

    if (error) throw new Error(error.message);
    return { id: row.id, cost };
  });

/* -------------------- Get one order (owner of order or admin) -------------------- */
export const getBbixOrder = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => ({ id: String(input.id) }))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("bbix_orders")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("Order not found");
    // RLS already guards. Hide proxy creds until delivered.
    if (row.status !== "delivered") {
      return { ...row, password: row.user_id === context.userId ? row.password : null };
    }
    return row;
  });

/* -------------------- List my orders -------------------- */
export const listMyBbixOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("bbix_orders")
      .select("id,status,cost,currency,speed,duration_days,proxy_ip,proxy_port,proxy_expires_at,created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

/* -------------------- Pay with wallet → auto-generate proxy -------------------- */
export const payBbixOrderFromWallet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => ({ id: String(input.id) }))
  .handler(async ({ data, context }) => {
    // Service role for atomic wallet ops + ignoring RLS where needed
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Load order, must belong to caller and still be pending_payment
    const { data: order, error: orderErr } = await supabaseAdmin
      .from("bbix_orders")
      .select("*")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (orderErr) throw new Error(orderErr.message);
    if (!order) throw new Error("Order not found");
    if (order.status !== "pending_payment")
      throw new Error(`Order is already ${order.status}`);

    // 2. Check & deduct wallet
    const { data: profile, error: pErr } = await supabaseAdmin
      .from("profiles")
      .select("wallet_balance")
      .eq("id", context.userId)
      .maybeSingle();
    if (pErr) throw new Error(pErr.message);
    const balance = Number(profile?.wallet_balance ?? 0);
    if (balance < Number(order.cost))
      throw new Error(`Insufficient wallet balance. Needed ${order.cost}৳, have ${balance}৳.`);

    const newBalance = balance - Number(order.cost);
    const { error: updErr } = await supabaseAdmin
      .from("profiles")
      .update({ wallet_balance: newBalance })
      .eq("id", context.userId);
    if (updErr) throw new Error(updErr.message);

    // Record wallet transaction (best-effort)
    await supabaseAdmin.from("wallet_transactions").insert({
      user_id: context.userId,
      type: "debit",
      amount: order.cost,
      note: `BBix Bypass order ${order.id}`,
    } as never);

    // 3. Mark paid
    await supabaseAdmin
      .from("bbix_orders")
      .update({ status: "paid", paid_at: new Date().toISOString(), payment_ref: "wallet" })
      .eq("id", order.id);

    // 4. Generate proxy via XRORX
    try {
      const genRes = await fetch(`${XRORX_BASE}/proxies/generate`, {
        method: "POST",
        headers: xrorxHeaders(),
        body: JSON.stringify({
          username: order.username,
          password: order.password,
          speed: order.speed,
          duration_days: order.duration_days,
          server_id: order.server_id,
          tag: order.tag || `bbix_${order.id.slice(0, 8)}`,
        }),
      });

      const body = await genRes.json().catch(() => ({}));

      if (!genRes.ok) {
        // Refund wallet on failure
        await supabaseAdmin
          .from("profiles")
          .update({ wallet_balance: balance })
          .eq("id", context.userId);
        await supabaseAdmin
          .from("bbix_orders")
          .update({
            status: "failed",
            last_error: `XRORX ${genRes.status}: ${JSON.stringify(body).slice(0, 400)}`,
          })
          .eq("id", order.id);
        throw new Error(
          `Proxy provisioning failed (${genRes.status}). Your wallet has been refunded.`,
        );
      }

      const proxy = body as {
        id?: number;
        ip?: string;
        port?: number;
        protocol?: string;
        expires_at?: string;
        server_name?: string;
      };

      await supabaseAdmin
        .from("bbix_orders")
        .update({
          status: "delivered",
          delivered_at: new Date().toISOString(),
          proxy_id: proxy.id ?? null,
          proxy_ip: proxy.ip ?? null,
          proxy_port: proxy.port ?? null,
          proxy_protocol: proxy.protocol ?? "SOCKS5",
          proxy_expires_at: proxy.expires_at ?? null,
          proxy_server_name: proxy.server_name ?? null,
        })
        .eq("id", order.id);

      return { ok: true, id: order.id };
    } catch (e) {
      // Network or other failure → refund + mark failed
      await supabaseAdmin
        .from("profiles")
        .update({ wallet_balance: balance })
        .eq("id", context.userId);
      await supabaseAdmin
        .from("bbix_orders")
        .update({
          status: "failed",
          last_error: e instanceof Error ? e.message : "Unknown provisioning error",
        })
        .eq("id", order.id);
      throw e;
    }
  });
