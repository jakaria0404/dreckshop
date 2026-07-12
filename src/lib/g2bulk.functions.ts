import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const BASE = "https://api.g2bulk.com/v1";
const USD_TO_BDT = 122;

// Tiered markup, same scheme as SMM
function markupFor(baseBdt: number) {
  if (baseBdt <= 100) return 60;
  if (baseBdt <= 1000) return 80;
  return 100;
}
export function calcTopupPriceBdt(usd: number) {
  const base = usd * USD_TO_BDT;
  return Math.ceil(base + markupFor(base));
}

function apiKey() {
  const k = process.env.G2BULK_API_KEY;
  if (!k) throw new Error("G2BULK_API_KEY not configured");
  return k;
}

async function g2(path: string, opts: { method?: "GET" | "POST"; body?: any } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method: opts.method ?? "GET",
    headers: {
      "X-API-Key": apiKey(),
      "Content-Type": "application/json",
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { /* keep null */ }
  if (!res.ok) throw new Error(json?.message || json?.detail?.message || `G2Bulk ${res.status}: ${text.slice(0, 200)}`);
  return json;
}

/* -------- Public catalog -------- */
export const listG2Games = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const r = await g2("/games");
    return { games: r?.games ?? [], error: null as string | null };
  } catch (e: any) {
    return { games: [] as any[], error: e?.message ?? "Failed" };
  }
});

export const getGameFields = createServerFn({ method: "POST" })
  .inputValidator((i: { game: string }) => ({ game: String(i.game) }))
  .handler(async ({ data }) => {
    try {
      const r = await g2("/games/fields", { method: "POST", body: { game: data.game } });
      return { info: r?.info ?? { fields: [], notes: "" }, error: null as string | null };
    } catch (e: any) {
      // Some games don't expose a fields endpoint — fall back to defaults
      return { info: { fields: [], notes: "" }, error: e?.message ?? "Failed" };
    }
  });

export const getGameServers = createServerFn({ method: "POST" })
  .inputValidator((i: { game: string }) => ({ game: String(i.game) }))
  .handler(async ({ data }) => {
    try {
      const r = await g2("/games/servers", { method: "POST", body: { game: data.game } });
      return { servers: r?.servers ?? {} as Record<string, string>, error: null as string | null };
    } catch (e: any) {
      return { servers: {} as Record<string, string>, error: e?.message ?? null };
    }
  });

export const getGameCatalogue = createServerFn({ method: "POST" })
  .inputValidator((i: { code: string }) => ({ code: String(i.code) }))
  .handler(async ({ data }) => {
    const r = await g2(`/games/${encodeURIComponent(data.code)}/catalogue`);
    const items = (r?.catalogues ?? []).map((c: any) => ({
      id: c.id,
      name: c.name,
      amount_usd: Number(c.amount),
      price_bdt: calcTopupPriceBdt(Number(c.amount)),
    }));
    return { game: r?.game, items };
  });

export const validatePlayer = createServerFn({ method: "POST" })
  .inputValidator((i: { game: string; user_id: string; server_id?: string; charname?: string }) => i)
  .handler(async ({ data }) => {
    return await g2("/games/checkPlayerId", { method: "POST", body: data });
  });

/* -------- Create top-up order: pay from wallet -------- */
export const createTopupOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: {
    game_code: string;
    game_name?: string;
    product_id?: string;
    catalogue_name: string;
    player_id: string;
    server_id?: string;
    charname?: string;
    remark?: string;
  }) => {
    if (!i.game_code || !i.catalogue_name || !i.player_id) throw new Error("Missing required fields");
    return i;
  })
  .handler(async ({ data, context }) => {
    // 1. Fetch catalogue to find current price for this denomination
    const cat = await g2(`/games/${encodeURIComponent(data.game_code)}/catalogue`);
    const item = (cat?.catalogues ?? []).find((c: any) => c.name === data.catalogue_name);
    if (!item) throw new Error(`Denomination "${data.catalogue_name}" not found`);
    const baseCost = calcTopupPriceBdt(Number(item.amount));

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Resolve customer-facing selling price from product_topup_packages if available
    let cost = baseCost;
    if (data.product_id) {
      const { data: pkg } = await supabaseAdmin
        .from("product_topup_packages")
        .select("custom_price_bdt,base_price_bdt,is_active")
        .eq("product_id", data.product_id)
        .eq("catalogue_name", data.catalogue_name)
        .maybeSingle();
      if (pkg) {
        if (pkg.is_active === false) throw new Error("This package is not available right now.");
        cost = Number(pkg.custom_price_bdt ?? pkg.base_price_bdt ?? baseCost);
      }
    }

    // 2. Check & deduct wallet
    const { data: profile } = await supabaseAdmin
      .from("profiles").select("wallet_balance").eq("id", context.userId).maybeSingle();
    const balance = Number(profile?.wallet_balance ?? 0);
    if (balance < cost) throw new Error(`Insufficient wallet balance. Needed ${cost}৳, have ${balance}৳.`);

    await supabaseAdmin.from("profiles")
      .update({ wallet_balance: balance - cost }).eq("id", context.userId);
    await supabaseAdmin.from("wallet_transactions").insert({
      user_id: context.userId, type: "debit", amount: cost,
      note: `Top-Up ${data.game_name ?? data.game_code} ${data.catalogue_name}`,
    } as never);

    // 3. Insert local order row
    const { data: row, error: insErr } = await supabaseAdmin
      .from("game_topup_orders")
      .insert({
        user_id: context.userId,
        game_code: data.game_code,
        game_name: data.game_name ?? null,
        catalogue_name: data.catalogue_name,
        player_id: data.player_id,
        server_id: data.server_id ?? null,
        charname: data.charname ?? null,
        cost,
        currency: "BDT",
        status: "submitting",
        remark: data.remark ?? null,
      })
      .select("id").single();
    if (insErr) throw new Error(insErr.message);

    // 4. Submit to G2Bulk
    try {
      const body: any = {
        catalogue_name: data.catalogue_name,
        player_id: data.player_id,
      };
      if (data.server_id) body.server_id = data.server_id;
      if (data.charname) body.charname = data.charname;
      if (data.remark) body.remark = data.remark;

      const resp = await g2(`/games/${encodeURIComponent(data.game_code)}/order`, { method: "POST", body });
      const order = resp?.order ?? {};
      await supabaseAdmin.from("game_topup_orders")
        .update({
          provider_order_id: order.order_id ?? null,
          player_name: order.player_name ?? null,
          status: (order.status ?? "PENDING").toLowerCase(),
        })
        .eq("id", row.id);
      return { id: row.id, provider_order_id: order.order_id, status: order.status, cost };
    } catch (e: any) {
      // Refund wallet on failure
      await supabaseAdmin.from("profiles")
        .update({ wallet_balance: balance }).eq("id", context.userId);
      await supabaseAdmin.from("wallet_transactions").insert({
        user_id: context.userId, type: "credit", amount: cost,
        note: `Refund: top-up failed (${data.game_code} ${data.catalogue_name})`,
      } as never);
      await supabaseAdmin.from("game_topup_orders")
        .update({ status: "failed", last_error: e?.message ?? "Unknown" })
        .eq("id", row.id);
      throw new Error(`Order failed: ${e?.message}. Wallet refunded.`);
    }
  });

/* -------- My orders -------- */
export const listMyTopupOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("game_topup_orders").select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false }).limit(50);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

/* -------- Admin: provider balance -------- */
export const getG2BulkBalance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: roles } = await context.supabase
      .from("user_roles").select("role").eq("user_id", context.userId);
    if (!(roles ?? []).some((r: any) => r.role === "admin" || r.role === "owner"))
      throw new Error("Forbidden");
    return await g2("/getMe");
  });

/* -------- Admin: bulk-import G2Bulk games as catalogue products -------- */
export const bulkImportG2Games = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: {
    games: Array<{ code: string; name: string; image?: string | null }>;
    category_id?: string | null;
    publish?: boolean;
  }) => {
    if (!Array.isArray(i.games) || i.games.length === 0) throw new Error("No games selected");
    return i;
  })
  .handler(async ({ data, context }) => {
    const { data: roles } = await context.supabase
      .from("user_roles").select("role").eq("user_id", context.userId);
    if (!(roles ?? []).some((r: any) => r.role === "admin" || r.role === "owner"))
      throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    function slugify(s: string) {
      return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    }

    const results: Array<{ code: string; status: "created" | "skipped" | "failed"; reason?: string; id?: string }> = [];

    for (const g of data.games) {
      try {
        // Skip if already imported
        const { data: existing } = await supabaseAdmin
          .from("products").select("id").eq("topup_game_code", g.code).maybeSingle();
        if (existing) { results.push({ code: g.code, status: "skipped", reason: "already imported", id: existing.id }); continue; }

        // Compute starting price from catalogue (best effort)
        let minPrice: number | null = null;
        try {
          const cat = await g2(`/games/${encodeURIComponent(g.code)}/catalogue`);
          const items = (cat?.catalogues ?? []) as Array<{ amount: number }>;
          if (items.length) {
            const prices = items.map((c) => calcTopupPriceBdt(Number(c.amount))).filter((n) => Number.isFinite(n));
            if (prices.length) minPrice = Math.min(...prices);
          }
        } catch { /* leave null */ }

        // Ensure slug uniqueness
        let baseSlug = slugify(g.name) || g.code.toLowerCase();
        let slug = baseSlug;
        let n = 2;
        while (true) {
          const { data: clash } = await supabaseAdmin.from("products").select("id").eq("slug", slug).maybeSingle();
          if (!clash) break;
          slug = `${baseSlug}-${n++}`;
        }

        const description = `Direct in-game recharge for ${g.name}.\n\n• Instant delivery after payment\n• Safe & reliable — official top-up channel\n• Just enter your Player ID and pick a package`;

        const { data: ins, error } = await supabaseAdmin.from("products").insert({
          name: g.name,
          slug,
          description,
          image_url: g.image ?? null,
          category_id: data.category_id ?? null,
          type: "variable",
          status: data.publish ? "published" : "draft",
          stock_status: "in_stock",
          regular_price: minPrice,
          topup_provider: "g2bulk",
          topup_game_code: g.code,
        } as never).select("id").single();
        if (error) throw new Error(error.message);
        const newId = (ins as any).id as string;

        // Auto-sync packages so admin can edit pricing immediately
        try {
          const cat = await g2(`/games/${encodeURIComponent(g.code)}/catalogue`);
          const rows = (cat?.catalogues ?? []).map((c: any, i: number) => ({
            product_id: newId,
            catalogue_name: c.name,
            amount_usd: Number(c.amount),
            base_price_bdt: calcTopupPriceBdt(Number(c.amount)),
            sort_order: i,
          }));
          if (rows.length) {
            await supabaseAdmin.from("product_topup_packages").upsert(rows as never, { onConflict: "product_id,catalogue_name" });
          }
        } catch { /* non-fatal */ }

        results.push({ code: g.code, status: "created", id: newId });
      } catch (e: any) {
        results.push({ code: g.code, status: "failed", reason: e?.message ?? "Unknown" });
      }
    }

    return { results };
  });

/* -------- Admin: sync top-up packages for a single product -------- */
export const syncTopupPackages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: { product_id: string }) => {
    if (!i.product_id) throw new Error("product_id required");
    return i;
  })
  .handler(async ({ data, context }) => {
    const { data: roles } = await context.supabase
      .from("user_roles").select("role").eq("user_id", context.userId);
    if (!(roles ?? []).some((r: any) => r.role === "admin" || r.role === "owner"))
      throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: prod } = await supabaseAdmin
      .from("products").select("id,topup_provider,topup_game_code").eq("id", data.product_id).maybeSingle();
    if (!prod || (prod as any).topup_provider !== "g2bulk" || !(prod as any).topup_game_code)
      throw new Error("Product is not bound to a G2Bulk game");

    const cat = await g2(`/games/${encodeURIComponent((prod as any).topup_game_code)}/catalogue`);
    const rows = (cat?.catalogues ?? []).map((c: any, i: number) => ({
      product_id: data.product_id,
      catalogue_name: c.name,
      amount_usd: Number(c.amount),
      base_price_bdt: calcTopupPriceBdt(Number(c.amount)),
      sort_order: i,
    }));
    if (rows.length) {
      // upsert preserves custom_price_bdt and is_active because we don't include them
      const { error } = await supabaseAdmin
        .from("product_topup_packages")
        .upsert(rows as never, { onConflict: "product_id,catalogue_name" });
      if (error) throw new Error(error.message);
    }
    return { synced: rows.length };
  });

/* -------- Admin: save package edits (selling price, active, order) -------- */
export const saveTopupPackages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: {
    product_id: string;
    rows: Array<{ id: string; custom_price_bdt: number | null; is_active: boolean; sort_order: number }>;
  }) => i)
  .handler(async ({ data, context }) => {
    const { data: roles } = await context.supabase
      .from("user_roles").select("role").eq("user_id", context.userId);
    if (!(roles ?? []).some((r: any) => r.role === "admin" || r.role === "owner"))
      throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    for (const r of data.rows) {
      const { error } = await supabaseAdmin
        .from("product_topup_packages")
        .update({
          custom_price_bdt: r.custom_price_bdt,
          is_active: r.is_active,
          sort_order: r.sort_order,
        } as never)
        .eq("id", r.id)
        .eq("product_id", data.product_id);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });


/* -------- Public: fetch live catalogue by stored game code -------- */
export const getTopupCatalogueByCode = createServerFn({ method: "POST" })
  .inputValidator((i: { code: string }) => ({ code: String(i.code) }))
  .handler(async ({ data }) => {
    try {
      const r = await g2(`/games/${encodeURIComponent(data.code)}/catalogue`);
      const items = (r?.catalogues ?? []).map((c: any) => ({
        id: c.id,
        name: c.name,
        amount_usd: Number(c.amount),
        price_bdt: calcTopupPriceBdt(Number(c.amount)),
      }));
      return { game: r?.game ?? null, items, error: null as string | null };
    } catch (e: any) {
      return { game: null, items: [] as any[], error: e?.message ?? "Failed" };
    }
  });

