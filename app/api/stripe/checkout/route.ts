import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { apiError } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { createUserClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";

const checkoutSchema = z.object({
  eventId: z.uuid(),
  packageId: z.uuid(),
  acquisition: z.record(z.string(), z.unknown()).default({}),
});

export async function POST(request: Request) {
  try {
    const input = checkoutSchema.parse(await request.json());
    const userClient = await createUserClient();
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: event } = await admin.from("events").select("id,host_id,title,status").eq("id", input.eventId).single();
    if (!event) return NextResponse.json({ error: "event_not_found" }, { status: 404 });
    const { data: membership } = await admin.from("host_members").select("role").eq("host_id", event.host_id).eq("user_id", user.id).maybeSingle();
    if (!membership) return NextResponse.json({ error: "forbidden" }, { status: 403 });

    const { data: packageRow } = await admin.from("packages").select("id,code,name_es,name_en,price_cents,currency,features,active").eq("id", input.packageId).eq("active", true).single();
    if (!packageRow || packageRow.price_cents == null) return NextResponse.json({ error: "package_not_for_sale" }, { status: 409 });

    const { data: order, error: orderError } = await admin.from("event_orders").insert({
      host_id: event.host_id,
      event_id: event.id,
      package_id: packageRow.id,
      package_snapshot: packageRow,
      amount_cents: packageRow.price_cents,
      currency: packageRow.currency,
      attribution_snapshot: input.acquisition,
    }).select("id").single();
    if (orderError) throw orderError;

    const env = getServerEnv();
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      client_reference_id: order.id,
      customer_email: user.email,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: packageRow.currency.toLowerCase(),
          unit_amount: packageRow.price_cents,
          product_data: { name: `${packageRow.name_es} — ${event.title}`, metadata: { package_code: packageRow.code } },
        },
      }],
      metadata: { order_id: order.id, event_id: event.id, host_id: event.host_id },
      payment_intent_data: { metadata: { order_id: order.id, event_id: event.id, host_id: event.host_id } },
      success_url: `${env.NEXT_PUBLIC_APP_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.NEXT_PUBLIC_APP_URL}/dashboard/events/${event.id}`,
    }, { idempotencyKey: `checkout:${order.id}` });

    await admin.from("event_orders").update({ stripe_checkout_session_id: session.id }).eq("id", order.id);
    await admin.from("events").update({ status: "checkout_pending", package_id: packageRow.id }).eq("id", event.id);
    return NextResponse.json({ checkoutUrl: session.url }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
