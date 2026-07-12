/**
 * Unified checkout — places an order for every product type and returns a
 * pay.dreckshop URL to redirect the customer to. After payment, the
 * `verifyDreckshopPayment` server fn calls `fulfilCheckoutOrderAfterGateway`
 * (in dreckshop-pay.server.ts) which auto-dispatches each item by its
 * fulfillment_type.
 */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const PAY_BASE = "https://verify.dreckshop.com/api/payment";

type FulfillmentType = "license_key" | "bbix_proxy" | "game_topup" | "manual" | "physical";

type CheckoutItemInput = {
  productId: string | null;
  variationId?: string | null;
  qty: number;
  customFields?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  /** Hint only — server re-derives from the product row. */
  fulfillmentType?: FulfillmentType;
};

type CheckoutInput = {
  items: CheckoutItemInput[];
  billing: {
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    country: string;
    city?: string;
  };
  notes?: string;
  couponCode?: string;
  origin: string;
};

function clean(s: unknown, max = 200) {
  return String(s ?? "").trim().slice(0, max);
}

/* ------------------ BBIX pricing (kept in sync with bbix.functions.ts) ----------- */
const FTP_SURCHARGE = 25;
const BBIX_PRICE_TABLE: Record<number, Record<7 | 30 | 365, number>> = {
  20:  { 7: 35,  30: 50,   365: 520 },
  30:  { 7: 60,  30: 70,   365: 734 },
  40:  { 7: 70,  30: 90,   365: 950 },
  50:  { 7: 80,  30: 150,  365: 1070 },
  60:  { 7: 100, 30: 160,  365: 1340 },
  100: { 7: 130, 30: 170,  365: 1630 },
  200: { 7: 190, 30: 320,  365: 3000 },
};
function calcBbixCost(speed: number, durationDays: number, hasFtp: boolean) {
  const speeds = Object.keys(BBIX_PRICE_TABLE).map(Number).sort((a, b) => a - b);
  const matched = BBIX_PRICE_TABLE[speed]
    ? speed
    : speeds.find((s) => s >= speed) ?? speeds[speeds.length - 1];
  const row = BBIX_PRICE_TABLE[matched];
  const d = Math.max(1, durationDays);
  let base: number;
  if (d <= 7) base = (row[7] * d) / 7;
  else if (d >= 365) base = (row[365] * d) / 365;
  else {
    const [lo, hi] = d <= 30 ? ([7, 30] as const) : ([30, 365] as const);
    const t = (d - lo) / (hi - lo);
    base = row[lo] + (row[hi] - row[lo]) * t;
  }
  return Math.round(base) + (hasFtp ? FTP_SURCHARGE : 0);
}

/* ------------------ Place order ----------- */
export const placeOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: CheckoutInput) => {
    if (!raw || !Array.isArray(raw.items) || raw.items.length === 0) {
      throw new Error("Cart is empty");
    }
    if (raw.items.length > 50) throw new Error("Too many items");
    if (!raw.billing) throw new Error("Billing details required");
    const billing = {
      firstName: clean(raw.billing.firstName, 60),
      lastName:  clean(raw.billing.lastName,  60),
      phone:     clean(raw.billing.phone,     30),
      email:     clean(raw.billing.email,    200).toLowerCase(),
      country:   clean(raw.billing.country,   60) || "Bangladesh",
      city:      clean(raw.billing.city,      80),
    };
    if (!billing.firstName) throw new Error("First name required");
    if (!billing.lastName)  throw new Error("Last name required");
    if (!billing.phone)     throw new Error("Phone required");
    if (!/.+@.+\..+/.test(billing.email)) throw new Error("Valid email required");

    const items = raw.items.map((i) => ({
      productId: i.productId ? String(i.productId) : null,
      variationId: i.variationId ? String(i.variationId) : null,
      qty: Math.max(1, Math.min(100, Math.floor(Number(i.qty) || 1))),
      customFields: (i.customFields && typeof i.customFields === "object") ? i.customFields : {},
      meta: (i.meta && typeof i.meta === "object") ? i.meta : {},
      fulfillmentType: i.fulfillmentType as FulfillmentType | undefined,
    }));

    return {
      items,
      billing,
      notes: clean(raw.notes, 1000),
      couponCode: clean(raw.couponCode, 60).toUpperCase(),
      origin: clean(raw.origin, 200).replace(/\/$/, ""),
    };
  })
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    /* -------- Build line items with server-verified prices -------- */
    type LineItem = {
      product_id: string | null;
      variation_id: string | null;
      product_name: string;
      variation_name: string | null;
      image_url: string | null;
      price: number;
      quantity: number;
      total: number;
      custom_fields: Record<string, unknown>;
      fulfillment_type: FulfillmentType;
    };
    const lineItems: LineItem[] = [];

    for (const it of data.items) {
      if (it.productId == null && it.fulfillmentType === "bbix_proxy") {
        // BBIX bypass — recompute cost server-side from meta
        const speed = Math.max(10, Math.min(1000, Number(it.meta.speed) || 100));
        const duration = Math.max(1, Math.min(365, Number(it.meta.duration_days) || 30));
        const hasFtp = !!it.meta.has_ftp;
        const cost = calcBbixCost(speed, duration, hasFtp);
        lineItems.push({
          product_id: null,
          variation_id: null,
          product_name: `BBIX Bypass · ${speed} Mbps · ${duration}d`,
          variation_name: null,
          image_url: null,
          price: cost,
          quantity: it.qty,
          total: cost * it.qty,
          custom_fields: {
            ...it.customFields,
            bbix: {
              speed,
              duration_days: duration,
              has_ftp: hasFtp,
              server_id: it.meta.server_id ?? null,
              username: clean(it.meta.username, 24),
              password: clean(it.meta.password, 48),
              tag: clean(it.meta.tag, 64) || null,
            },
          },
          fulfillment_type: "bbix_proxy",
        });
        continue;
      }

      if (!it.productId) throw new Error("Invalid cart item (no product)");

      const { data: product, error: pErr } = await supabaseAdmin
        .from("products")
        .select("id,name,image_url,regular_price,sale_price,type,status,fulfillment_type")
        .eq("id", it.productId)
        .eq("status", "published")
        .maybeSingle();
      if (pErr || !product) throw new Error("Product no longer available");

      let price = Number(product.sale_price ?? product.regular_price ?? 0);
      let variationName: string | null = null;

      if (it.variationId) {
        const { data: v } = await supabaseAdmin
          .from("product_variations")
          .select("id,name,regular_price,sale_price,stock_status")
          .eq("id", it.variationId)
          .eq("product_id", product.id)
          .maybeSingle();
        if (!v) throw new Error("Variation no longer available");
        if (v.stock_status === "out_of_stock") throw new Error(`${product.name}: out of stock`);
        variationName = v.name;
        price = Number(v.sale_price ?? v.regular_price ?? 0);
      }

      if (!(price > 0)) throw new Error(`${product.name}: invalid price`);

      lineItems.push({
        product_id: product.id,
        variation_id: it.variationId ?? null,
        product_name: product.name,
        variation_name: variationName,
        image_url: product.image_url,
        price,
        quantity: it.qty,
        total: price * it.qty,
        custom_fields: it.customFields,
        fulfillment_type: (product.fulfillment_type as FulfillmentType) ?? "manual",
      });
    }

    const subtotal = lineItems.reduce((s, l) => s + l.total, 0);

    /* -------- Coupon (optional, very simple) -------- */
    let couponDiscount = 0;
    let couponCode: string | null = null;
    let couponRow: { code: string; used_count: number } | null = null;
    if (data.couponCode) {
      const { data: coupon } = await supabaseAdmin
        .from("coupons")
        .select("code,discount_type,discount_amount,min_purchase,usage_limit,used_count,active,expires_at")
        .eq("code", data.couponCode)
        .maybeSingle();
      if (coupon && coupon.active) {
        const notExpired = !coupon.expires_at || new Date(coupon.expires_at) > new Date();
        const minOk = !coupon.min_purchase || subtotal >= Number(coupon.min_purchase);
        const usesOk = !coupon.usage_limit || (coupon.used_count ?? 0) < Number(coupon.usage_limit);
        if (notExpired && minOk && usesOk) {
          if (coupon.discount_type === "percent" || coupon.discount_type === "percentage") {
            couponDiscount = Math.round(subtotal * (Number(coupon.discount_amount) / 100));
          } else {
            couponDiscount = Math.min(subtotal, Number(coupon.discount_amount));
          }
          couponCode = coupon.code;
          couponRow = { code: coupon.code, used_count: coupon.used_count ?? 0 };
        }
      }
    }


    const total = Math.max(0, subtotal - couponDiscount);
    if (total <= 0) throw new Error("Order total must be greater than zero");

    /* -------- Generate order number -------- */
    const { data: numRow } = await supabaseAdmin.rpc("generate_order_number");
    const orderNumber = (numRow as string) ?? `DS${Date.now()}`;

    /* -------- Insert order + items -------- */
    const { data: order, error: oErr } = await supabaseAdmin
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: context.userId,
        status: "pending",
        payment_status: "pending",
        payment_method: "dreckshop_pay",
        customer_name: `${data.billing.firstName} ${data.billing.lastName}`.trim(),
        customer_email: data.billing.email,
        customer_phone: data.billing.phone,
        billing_first_name: data.billing.firstName,
        billing_last_name: data.billing.lastName,
        billing_country: data.billing.country,
        billing_city: data.billing.city || null,
        order_notes: data.notes || null,
        subtotal,
        discount: couponDiscount,
        coupon_code: couponCode,
        coupon_discount: couponDiscount,
        total,
        currency: "BDT",
        custom_fields: {
          items_fulfillment: lineItems.map((l) => l.fulfillment_type),
        },
      })
      .select("id,order_number")
      .single();
    if (oErr || !order) throw new Error(oErr?.message || "Could not create order");

    const itemRows = lineItems.map((l) => ({
      order_id: order.id,
      product_id: l.product_id,
      variation_id: l.variation_id,
      product_name: l.product_name,
      variation_name: l.variation_name,
      image_url: l.image_url,
      price: l.price,
      quantity: l.quantity,
      total: l.total,
      custom_fields: { ...l.custom_fields, fulfillment_type: l.fulfillment_type },
    }));
    const { error: iErr } = await supabaseAdmin.from("order_items").insert(itemRows);
    if (iErr) throw new Error(iErr.message);

    /* -------- Bump coupon usage -------- */
    if (couponRow) {
      await supabaseAdmin
        .from("coupons")
        .update({ used_count: couponRow.used_count + 1 })
        .eq("code", couponRow.code);
    }


    /* -------- Create pay.dreckshop session -------- */
    const apiKey = process.env.DRECKSHOP_PAY_API_KEY;
    if (!apiKey) throw new Error("Payment gateway not configured");

    const successUrl = `${data.origin}/payment/return?type=checkout&order=${order.id}`;
    const cancelUrl = `${data.origin}/payment/cancel?type=checkout&order=${order.id}`;

    const res = await fetch(`${PAY_BASE}/create`, {
      method: "POST",
      headers: { "API-KEY": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: String(total),
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: {
          order_id: order.id,
          order_number: order.order_number,
          type: "checkout",
          user_id: context.userId,
          cus_name: `${data.billing.firstName} ${data.billing.lastName}`.trim(),
          cus_email: data.billing.email,
          phone: data.billing.phone,
        },
      }),
    });
    const body = await res.json().catch(() => ({} as { status?: boolean; message?: string; payment_url?: string }));
    if (!res.ok || !body.status || !body.payment_url) {
      // Roll order back into cancelled state so the customer can retry
      await supabaseAdmin
        .from("orders")
        .update({ status: "cancelled", payment_status: "failed" })
        .eq("id", order.id);
      throw new Error(body.message || `Payment gateway error (${res.status})`);
    }

    await supabaseAdmin
      .from("orders")
      .update({ payment_payload: { create: body } })
      .eq("id", order.id);

    return {
      orderId: order.id,
      orderNumber: order.order_number,
      paymentUrl: body.payment_url,
    };
  });

/* ------------------ Coupon preview (optional) ----------- */
export const previewCoupon = createServerFn({ method: "POST" })
  .inputValidator((input: { code: string; subtotal: number }) => ({
    code: clean(input.code, 60).toUpperCase(),
    subtotal: Math.max(0, Number(input.subtotal) || 0),
  }))
  .handler(async ({ data }) => {
    if (!data.code) return { ok: false as const, message: "Enter a code" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: coupon } = await supabaseAdmin
      .from("coupons")
      .select("code,discount_type,discount_amount,min_purchase,usage_limit,used_count,active,expires_at")
      .eq("code", data.code)
      .maybeSingle();
    if (!coupon || !coupon.active) return { ok: false as const, message: "Invalid coupon" };
    if (coupon.expires_at && new Date(coupon.expires_at) <= new Date())
      return { ok: false as const, message: "Coupon expired" };
    if (coupon.min_purchase && data.subtotal < Number(coupon.min_purchase))
      return { ok: false as const, message: `Minimum order ${coupon.min_purchase}৳` };
    if (coupon.usage_limit && (coupon.used_count ?? 0) >= Number(coupon.usage_limit))
      return { ok: false as const, message: "Coupon usage limit reached" };
    const isPct = coupon.discount_type === "percent" || coupon.discount_type === "percentage";
    const discount = isPct
      ? Math.round(data.subtotal * (Number(coupon.discount_amount) / 100))
      : Math.min(data.subtotal, Number(coupon.discount_amount));
    return { ok: true as const, code: coupon.code, discount, label: isPct ? `${coupon.discount_amount}% off` : `${coupon.discount_amount}৳ off` };
  });
