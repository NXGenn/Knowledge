// Supabase Edge Function: verify-payment
// Verifies the Razorpay signature returned by client-side checkout,
// marks the payment row `paid`, and activates the enrollment.
// deno-lint-ignore-file no-explicit-any

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createHmac } from "https://deno.land/std@0.224.0/node/crypto.ts";

const RZP_KEY_SECRET = Deno.env.get("RAZORPAY_KEY_SECRET")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const jwt = authHeader.replace("Bearer ", "");
    const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
    const { data: user } = await sb.auth.getUser(jwt);
    if (!user?.user) return json({ error: "unauthorized" }, 401);

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature)
      return json({ error: "missing_fields" }, 400);

    const expected = createHmac("sha256", RZP_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expected !== razorpay_signature) return json({ error: "invalid_signature" }, 400);

    // Look up payment
    const { data: pay, error: pErr } = await sb
      .from("payments")
      .select("id, user_id, batch_id, amount")
      .eq("razorpay_order_id", razorpay_order_id)
      .single();
    if (pErr || !pay) return json({ error: "payment_not_found" }, 404);
    if (pay.user_id !== user.user.id) return json({ error: "forbidden" }, 403);

    // Update payment + enrollment atomically-ish
    await sb
      .from("payments")
      .update({ status: "paid", razorpay_payment_id })
      .eq("razorpay_order_id", razorpay_order_id);

    await sb
      .from("enrollments")
      .upsert(
        { user_id: pay.user_id, batch_id: pay.batch_id, status: "active", enrolled_at: new Date().toISOString() },
        { onConflict: "user_id,batch_id" }
      );

    return json({ ok: true });
  } catch (e: any) {
    return json({ error: e?.message ?? "unknown" }, 500);
  }
});

function json(body: any, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}
