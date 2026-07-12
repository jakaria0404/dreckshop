import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * pay.dreckshop.com payment gateway integration.
 *
 * Endpoints:
 *   POST https://verify.dreckshop.com/api/payment/create   → returns { status, message, payment_url }
 *   POST https://verify.dreckshop.com/api/payment/verify   → returns { status:'COMPLETED'|'PENDING'|'ERROR', amount, transaction_id, metadata, ... }
 *
 * Auth header: `API-KEY: <DRECKSHOP_PAY_API_KEY>`
 */

const PAY_BASE = "https://verify.dreckshop.com/api/payment";

function payHeaders() {
  const key = process.env.DRECKSHOP_PAY_API_KEY;
  if (!key) throw new Error("DRECKSHOP_PAY_API_KEY not configured");
  return {
    "API-KEY": key,
    "Content-Type": "application/json",
  } as Record<string, string>;
}

type CreateResp = { status: boolean; message?: string; payment_url?: string };
type VerifyResp = {
  status: "COMPLETED" | "PENDING" | "ERROR" | string;
  cus_name?: string;
  cus_email?: string;
  amount?: string | number;
  transaction_id?: string;
  payment_method?: string;
  metadata?: Record<string, unknown>;
  message?: string;
};

/* ------------------------------------------------------------------ */
/*  Create payment URL for a BBIX Bypass order                        */
/* ------------------------------------------------------------------ */
export const createBbixPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; origin: string }) => ({
    id: String(input.id),
    origin: String(input.origin).replace(/\/$/, ""),
  }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: order, error } = await supabaseAdmin
      .from("bbix_orders")
      .select("*")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!order) throw new Error("Order not found");
    if (order.status !== "pending_payment")
      throw new Error(`Order is already ${order.status}`);

    // Fetch customer info
    const { data: prof } = await supabaseAdmin
      .from("profiles")
      .select("full_name, email")
      .eq("id", context.userId)
      .maybeSingle();
    const email = (prof as { email?: string } | null)?.email
      || (context.claims as { email?: string })?.email
      || "customer@dreckshop.com";
    const name = (prof as { full_name?: string } | null)?.full_name || "Dreck Customer";

    const successUrl = `${data.origin}/payment/return?type=bbix&order=${order.id}`;
    const cancelUrl = `${data.origin}/payment/cancel?type=bbix&order=${order.id}`;

    const res = await fetch(`${PAY_BASE}/create`, {
      method: "POST",
      headers: payHeaders(),
      body: JSON.stringify({
        amount: String(order.cost),
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: {
          order_id: order.id,
          type: "bbix",
          user_id: context.userId,
          cus_name: name,
          cus_email: email,
        },
      }),
    });

    const body = (await res.json().catch(() => ({}))) as CreateResp;
    if (!res.ok || !body.status || !body.payment_url) {
      throw new Error(body.message || `Gateway error (${res.status})`);
    }

    // Persist the payment URL on the order so retrying loads it back
    await supabaseAdmin
      .from("bbix_orders")
      .update({ payment_url: body.payment_url })
      .eq("id", order.id);

    return { payment_url: body.payment_url };
  });

/* ------------------------------------------------------------------ */
/*  Verify a payment by transaction_id (called from /payment/return)  */
/* ------------------------------------------------------------------ */
export const verifyDreckshopPayment = createServerFn({ method: "POST" })
  .inputValidator((input: { transactionId: string }) => ({
    transactionId: String(input.transactionId),
  }))
  .handler(async ({ data }) => {
    const res = await fetch(`${PAY_BASE}/verify`, {
      method: "POST",
      headers: payHeaders(),
      body: JSON.stringify({ transaction_id: data.transactionId }),
    });
    const body = (await res.json().catch(() => ({}))) as VerifyResp;
    if (!res.ok) throw new Error(body.message || `Verify failed (${res.status})`);

    const meta = (body.metadata ?? {}) as { order_id?: string; type?: string };

    if (body.status === "COMPLETED" && meta.order_id) {
      if (meta.type === "bbix") {
        const { fulfilBbixOrderAfterGateway } = await import("./dreckshop-pay.server");
        await fulfilBbixOrderAfterGateway(meta.order_id, data.transactionId, body);
      } else if (meta.type === "checkout") {
        const { fulfilCheckoutOrderAfterGateway } = await import("./dreckshop-pay.server");
        await fulfilCheckoutOrderAfterGateway(meta.order_id, data.transactionId, body);
      }
    }

    return {
      status: body.status,
      orderId: meta.order_id ?? null,
      type: meta.type ?? null,
      amount: body.amount ?? null,
      paymentMethod: body.payment_method ?? null,
    };
  });
