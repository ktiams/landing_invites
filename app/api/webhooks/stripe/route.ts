import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getServerEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const secret = getServerEnv().STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return NextResponse.json({ error: "webhook_not_configured" }, { status: 503 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      if (session.payment_status !== "paid") return NextResponse.json({ received: true });
      const orderId = session.metadata?.order_id ?? session.client_reference_id;
      const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
      if (!orderId || !paymentIntentId || session.amount_total == null || !session.currency) throw new Error("incomplete_checkout_session");
      const admin = createAdminClient();
      const { error } = await admin.rpc("record_payment_succeeded", {
        p_order_id: orderId,
        p_payment_intent_id: paymentIntentId,
        p_checkout_session_id: session.id,
        p_amount_cents: session.amount_total,
        p_currency: session.currency,
        p_paid_at: new Date(event.created * 1000).toISOString(),
        p_stripe_event_id: event.id,
      });
      if (error) throw error;
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook processing failed", { stripeEventId: event.id, type: event.type, error });
    return NextResponse.json({ error: "processing_failed" }, { status: 500 });
  }
}
