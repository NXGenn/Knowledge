// Supabase Edge Function: create-payment-order
// deno-lint-ignore-file no-explicit-any
//
// Deploy:   supabase functions deploy create-payment-order --no-verify-jwt=false
// Secrets:  supabase secrets set RAZORPAY_KEY_ID=... RAZORPAY_KEY_SECRET=...
//
// Expects an authenticated request. Body: { batch_id: string }

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RZP_KEY_ID = Deno.env.get("RAZORPAY_KEY_ID")!;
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
    const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
    });
    const { data: user } = await sb.auth.getUser(jwt);
    if (!user?.user) return json({ error: "unauthorized" }, 401);

    const { batch_id } = await req.json();
    if (!batch_id) return json({ error: "batch_id required" }, 400);

    // Server-authoritative price
    const { data: batch, error: bErr } = await sb.from("batches").select("id, price").eq("id", batch_id).single();
    if (bErr || !batch) return json({ error: "batch not found" }, 404);

    // Create Razorpay order
    const orderRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: "Basic " + btoa(`${RZP_KEY_ID}:${RZP_KEY_SECRET}`),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: batch.price * 100, // paise
        currency: "INR",
        notes: { user_id: user.user.id, batch_id },
      }),
    });
    if (!orderRes.ok) return json({ error: "razorpay_error", detail: await orderRes.text() }, 502);
    const order = await orderRes.json();

    // Persist payment row via service role
    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
    const { error: pErr } = await admin.from("payments").insert({
      user_id: user.user.id,
      batch_id,
      razorpay_order_id: order.id,
      amount: batch.price,
      status: "created",
    });
    if (pErr) return json({ error: "db_insert_failed", detail: pErr.message }, 500);

    return json({ order_id: order.id, amount: order.amount, currency: order.currency, key_id: RZP_KEY_ID });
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
