// Supabase Edge Function: razorpay-webhook
// Configure the webhook in Razorpay dashboard → point to this function URL
// and set the same secret in supabase secrets: RAZORPAY_WEBHOOK_SECRET.
// deno-lint-ignore-file no-explicit-any
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createHmac } from "https://deno.land/std@0.224.0/node/crypto.ts";

const WEBHOOK_SECRET = Deno.env.get("RAZORPAY_WEBHOOK_SECRET")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

Deno.serve(async (req) => {
  try {
    const raw = await req.text();
    const sig = req.headers.get("x-razorpay-signature") ?? "";


    
    const expected = createHmac("sha256", WEBHOOK_SECRET).update(raw).digest("hex");
    if (expected !== sig) return new Response("bad signature", { status: 400 });

    const evt = JSON.parse(raw);
    const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    if (evt.event === "payment.captured" || evt.event === "order.paid") {
      const payment = evt.payload?.payment?.entity;
      const orderId = payment?.order_id;
      if (orderId) {
        const { data: pay } = await sb
          .from("payments")
          .select("user_id, batch_id")
          .eq("razorpay_order_id", orderId)
          .single();
        if (pay) {
          await sb
            .from("payments")
            .update({ status: "paid", razorpay_payment_id: payment.id })
            .eq("razorpay_order_id", orderId);
          await sb.from("enrollments").upsert(
            { user_id: pay.user_id, batch_id: pay.batch_id, status: "active", enrolled_at: new Date().toISOString() },
            { onConflict: "user_id,batch_id" }
          );
        }
      }
    }

    return new Response("ok");
  } catch (e: any) {
    return new Response(e?.message ?? "error", { status: 500 });
  }
});
