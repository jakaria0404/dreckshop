/**
 * Server-only fulfillment dispatchers. Runs after pay.dreckshop confirms a
 * payment. Two flavors:
 *
 *   fulfilBbixOrderAfterGateway   — legacy single-purpose BBIX bypass orders
 *   fulfilCheckoutOrderAfterGateway — unified checkout orders (any number
 *                                     of mixed line items)
 *
 * Each line item is dispatched by its `custom_fields.fulfillment_type`:
 *
 *   bbix_proxy   → provisioned via XRORX, also mirrored into bbix_orders so
 *                  the customer dashboard can show credentials.
 *   license_key  → picks one unused row from license_keys + marks it used.
 *   game_topup   → marks the order line "awaiting" (manual top-up for now).
 *   manual /
 *   physical     → flips order to "processing" so admin can ship/work it.
 */
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const XRORX_BASE = "https://api.xrorx.com/api/public/v1";

function xrorxHeaders() {
  const key = process.env.XRORX_API_KEY;
  if (!key) throw new Error("XRORX_API_KEY not configured");
  return {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  } as Record<string, string>;
}

/* ------------------------------------------------------------------ */
/*  BBIX (legacy direct flow)                                         */
/* ------------------------------------------------------------------ */
export async function fulfilBbixOrderAfterGateway(
  orderId: string,
  transactionId: string,
  _verifyBody: unknown,
) {
  const { data: order } = await supabaseAdmin
    .from("bbix_orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return;
  if (order.status === "delivered") return;

  if (order.status === "pending_payment") {
    await supabaseAdmin
      .from("bbix_orders")
      .update({
        status: "paid",
        paid_at: new Date().toISOString(),
        payment_ref: transactionId,
      })
      .eq("id", orderId);
  }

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
      await supabaseAdmin
        .from("bbix_orders")
        .update({
          status: "failed",
          last_error: `XRORX ${genRes.status}: ${JSON.stringify(body).slice(0, 400)}`,
        })
        .eq("id", orderId);
      return;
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
      .eq("id", orderId);
  } catch (e) {
    await supabaseAdmin
      .from("bbix_orders")
      .update({
        status: "failed",
        last_error: e instanceof Error ? e.message : "Unknown provisioning error",
      })
      .eq("id", orderId);
  }
}

/* ------------------------------------------------------------------ */
/*  Unified checkout dispatcher                                       */
/* ------------------------------------------------------------------ */
type CustomFieldsRecord = Record<string, unknown>;

function asObject(v: unknown): CustomFieldsRecord {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as CustomFieldsRecord) : {};
}

export async function fulfilCheckoutOrderAfterGateway(
  orderId: string,
  transactionId: string,
  verifyBody: { amount?: string | number; payment_method?: string },
) {
  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return;
  if (order.payment_status === "paid" && order.status !== "pending") {
    // Already processed — nothing to do
    return;
  }

  await supabaseAdmin
    .from("orders")
    .update({
      payment_status: "paid",
      transaction_id: transactionId,
      payment_method: verifyBody.payment_method || order.payment_method,
      status: "processing",
    })
    .eq("id", orderId);

  // Pull line items
  const { data: items } = await supabaseAdmin
    .from("order_items")
    .select("*")
    .eq("order_id", orderId);
  if (!items || items.length === 0) return;

  let allDelivered = true;
  let anyManual = false;

  for (const item of items) {
    const cf = asObject(item.custom_fields);
    const fulfillment =
      (cf.fulfillment_type as string) ||
      (order.custom_fields && asObject(order.custom_fields).fulfillment_type as string) ||
      "manual";

    try {
      if (fulfillment === "license_key" && item.product_id) {
        const needed = item.quantity ?? 1;
        const { data: keys } = await supabaseAdmin
          .from("license_keys")
          .select("id,license_key")
          .eq("product_id", item.product_id)
          .is("used_at", null)
          .limit(needed);
        if (!keys || keys.length < needed) {
          allDelivered = false;
          await supabaseAdmin
            .from("order_items")
            .update({ custom_fields: { ...cf, delivery_status: "out_of_stock" } })
            .eq("id", item.id);
          continue;
        }
        const keyIds = keys.map((k) => k.id);
        await supabaseAdmin
          .from("license_keys")
          .update({
            used_at: new Date().toISOString(),
            used_in_order_id: orderId,
          })
          .in("id", keyIds);
        await supabaseAdmin
          .from("order_items")
          .update({
            custom_fields: {
              ...cf,
              delivery_status: "delivered",
              license_keys: keys.map((k) => k.license_key),
            },
          })
          .eq("id", item.id);
        continue;
      }

      if (fulfillment === "bbix_proxy") {
        const bbix = asObject(cf.bbix);
        // Insert a mirror row so the customer dashboard can render it
        const { data: bbixRow } = await supabaseAdmin
          .from("bbix_orders")
          .insert({
            user_id: order.user_id!,
            status: "paid",
            payment_ref: transactionId,
            paid_at: new Date().toISOString(),
            cost: Number(item.price) || 0,
            currency: "BDT",
            speed: Number(bbix.speed) || 100,
            duration_days: Number(bbix.duration_days) || 30,
            // has_ftp captured in custom_fields only — table doesn't store it
            server_id: bbix.server_id == null ? null : Number(bbix.server_id),
            username: String(bbix.username || ""),
            password: String(bbix.password || ""),
            tag: (bbix.tag as string | null) ?? `co_${orderId.slice(0, 6)}`,
          })
          .select("id")
          .single();

        const genRes = await fetch(`${XRORX_BASE}/proxies/generate`, {
          method: "POST",
          headers: xrorxHeaders(),
          body: JSON.stringify({
            username: bbix.username,
            password: bbix.password,
            speed: Number(bbix.speed) || 100,
            duration_days: Number(bbix.duration_days) || 30,
            server_id: bbix.server_id,
            tag: bbix.tag || `co_${orderId.slice(0, 6)}`,
          }),
        });
        const body = await genRes.json().catch(() => ({}));
        if (!genRes.ok) {
          allDelivered = false;
          if (bbixRow?.id) {
            await supabaseAdmin
              .from("bbix_orders")
              .update({
                status: "failed",
                last_error: `XRORX ${genRes.status}: ${JSON.stringify(body).slice(0, 400)}`,
              })
              .eq("id", bbixRow.id);
          }
          await supabaseAdmin
            .from("order_items")
            .update({ custom_fields: { ...cf, delivery_status: "failed", bbix_order_id: bbixRow?.id ?? null } })
            .eq("id", item.id);
          continue;
        }
        const proxy = body as {
          id?: number; ip?: string; port?: number;
          protocol?: string; expires_at?: string; server_name?: string;
        };
        if (bbixRow?.id) {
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
            .eq("id", bbixRow.id);
        }
        await supabaseAdmin
          .from("order_items")
          .update({
            custom_fields: {
              ...cf,
              delivery_status: "delivered",
              bbix_order_id: bbixRow?.id ?? null,
              proxy: {
                ip: proxy.ip,
                port: proxy.port,
                protocol: proxy.protocol,
                expires_at: proxy.expires_at,
                server_name: proxy.server_name,
              },
            },
          })
          .eq("id", item.id);
        continue;
      }

      // game_topup / manual / physical → admin handles
      anyManual = true;
      allDelivered = false;
      await supabaseAdmin
        .from("order_items")
        .update({ custom_fields: { ...cf, delivery_status: "awaiting" } })
        .eq("id", item.id);
    } catch (e) {
      allDelivered = false;
      await supabaseAdmin
        .from("order_items")
        .update({
          custom_fields: {
            ...cf,
            delivery_status: "error",
            delivery_error: e instanceof Error ? e.message : "Unknown error",
          },
        })
        .eq("id", item.id);
    }
  }

  await supabaseAdmin
    .from("orders")
    .update({
      status: allDelivered ? "completed" : "processing",
      custom_fields: {
        ...asObject(order.custom_fields),
        gateway: { transactionId, amount: verifyBody.amount ?? null },
        requires_manual: anyManual,
        delivered_at: allDelivered ? new Date().toISOString() : null,
      },
    })
    .eq("id", orderId);
}
