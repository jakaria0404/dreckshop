import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const MP_URL = "https://motherpanel.com/api/v2";

// Pricing config: provider rate is per 1000 units in USD.
// Tiered markup based on base BDT cost:
//   base <= 100   → +60 BDT
//   base <= 1000  → +80 BDT
//   base >  1000  → +100 BDT
const USD_TO_BDT = 122;
function markupFor(baseBdt: number) {
  if (baseBdt <= 100) return 60;
  if (baseBdt <= 1000) return 80;
  return 100;
}

export type SmmService = {
  service: number;
  name: string;
  type: string;
  category: string;
  rate: string; // USD per 1000
  min: string;
  max: string;
  refill?: boolean;
  cancel?: boolean;
};

function apiKey() {
  const k = process.env.MOTHERPANEL_API_KEY;
  if (!k) throw new Error("MOTHERPANEL_API_KEY not configured");
  return k;
}

async function mpCall(params: Record<string, string | number>) {
  const body = new URLSearchParams({ key: apiKey(), ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
  const res = await fetch(MP_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { /* keep null */ }
  if (!res.ok) throw new Error(`Motherpanel ${res.status}: ${text.slice(0, 300)}`);
  return json;
}

export function calcSmmPrice(rateUsdPer1000: number, quantity: number) {
  const base = (rateUsdPer1000 * quantity) / 1000 * USD_TO_BDT;
  return Math.ceil(base + markupFor(base));
}

/* -------- Public: list services with BDT pricing meta -------- */
export const listSmmServices = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const services = (await mpCall({ action: "services" })) as SmmService[];
    return {
      services: services ?? [],
      usd_to_bdt: USD_TO_BDT,
      error: null as string | null,
    };
  } catch (e: any) {
    return { services: [] as SmmService[], usd_to_bdt: USD_TO_BDT, error: e?.message ?? "Failed" };
  }
});

/* -------- Admin: balance -------- */
export const getSmmBalance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: roles } = await context.supabase
      .from("user_roles").select("role").eq("user_id", context.userId);
    if (!(roles ?? []).some((r: any) => r.role === "admin" || r.role === "owner"))
      throw new Error("Forbidden");
    return await mpCall({ action: "balance" });
  });

/* -------- Create order (pay from wallet) -------- */
export const createSmmOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { service_id: number; link: string; quantity: number }) => {
    const service_id = Number(input.service_id);
    const quantity = Math.max(1, Math.floor(Number(input.quantity) || 0));
    const link = String(input.link || "").trim();
    if (!service_id || !quantity || !link) throw new Error("service_id, link, quantity required");
    if (!/^https?:\/\//i.test(link)) throw new Error("Link must start with http(s)://");
    return { service_id, link, quantity };
  })
  .handler(async ({ data, context }) => {
    // 1. Find service to compute price
    const services = (await mpCall({ action: "services" })) as SmmService[];
    const svc = services.find((s) => Number(s.service) === data.service_id);
    if (!svc) throw new Error("Service not found");
    const min = Number(svc.min), max = Number(svc.max);
    if (data.quantity < min || data.quantity > max)
      throw new Error(`Quantity must be between ${min} and ${max}`);
    const cost = calcSmmPrice(Number(svc.rate), data.quantity);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 2. Check & deduct wallet
    const { data: profile } = await supabaseAdmin
      .from("profiles").select("wallet_balance").eq("id", context.userId).maybeSingle();
    const balance = Number(profile?.wallet_balance ?? 0);
    if (balance < cost) throw new Error(`Insufficient wallet balance. Needed ${cost}৳, have ${balance}৳.`);

    await supabaseAdmin.from("profiles")
      .update({ wallet_balance: balance - cost }).eq("id", context.userId);
    await supabaseAdmin.from("wallet_transactions").insert({
      user_id: context.userId, type: "debit", amount: cost,
      note: `SMM ${svc.name} x${data.quantity}`,
    } as never);

    // 3. Insert order row
    const { data: row, error: insErr } = await supabaseAdmin
      .from("smm_orders")
      .insert({
        user_id: context.userId,
        service_id: data.service_id,
        service_name: svc.name,
        category: svc.category,
        link: data.link,
        quantity: data.quantity,
        cost,
        currency: "BDT",
        status: "submitting",
      })
      .select("id").single();
    if (insErr) throw new Error(insErr.message);

    // 4. Submit to motherpanel
    try {
      const resp = await mpCall({
        action: "add",
        service: data.service_id,
        link: data.link,
        quantity: data.quantity,
      });
      if (resp?.error) throw new Error(String(resp.error));
      const orderId = Number(resp?.order);
      await supabaseAdmin.from("smm_orders")
        .update({ provider_order_id: orderId, status: "submitted" })
        .eq("id", row.id);
      return { id: row.id, provider_order_id: orderId, cost };
    } catch (e: any) {
      // Refund wallet
      await supabaseAdmin.from("profiles")
        .update({ wallet_balance: balance }).eq("id", context.userId);
      await supabaseAdmin.from("smm_orders")
        .update({ status: "failed", last_error: e?.message ?? "Unknown error" })
        .eq("id", row.id);
      throw new Error(`Order failed: ${e?.message}. Wallet refunded.`);
    }
  });

/* -------- Status -------- */
export const getSmmOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => ({ id: String(input.id) }))
  .handler(async ({ data, context }) => {
    const { data: row } = await context.supabase
      .from("smm_orders").select("*").eq("id", data.id).maybeSingle();
    if (!row) throw new Error("Order not found");
    if (!row.provider_order_id) return row;
    const status = await mpCall({ action: "status", order: row.provider_order_id });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("smm_orders").update({
      status: status?.status ?? row.status,
      start_count: status?.start_count ?? null,
      remains: status?.remains ?? null,
      charge: status?.charge ?? null,
    }).eq("id", row.id);
    return { ...row, ...status };
  });

/* -------- My orders -------- */
export const listMySmmOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("smm_orders").select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false }).limit(50);
    if (error) throw new Error(error.message);
    return data ?? [];
  });
