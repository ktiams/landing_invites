import { NextResponse } from "next/server";
import { z } from "zod";
import { hashGuestToken } from "@/lib/guest-token";
import { apiError } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({
  fullName: z.string().trim().min(2).max(150),
  email: z.email().max(254),
  phone: z.string().trim().min(7).max(30),
  attending: z.boolean(),
  dietaryRestrictions: z.string().trim().max(1000).optional(),
  message: z.string().trim().max(2000).optional(),
  token: z.string().min(24).max(300).optional(),
  companions: z.array(z.object({
    fullName: z.string().trim().min(2).max(150),
    dietaryRestrictions: z.string().trim().max(1000).optional(),
  })).max(20).default([]),
});

export async function POST(request: Request, context: { params: Promise<{ eventId: string }> }) {
  try {
    const { eventId } = await context.params;
    const id = z.uuid().parse(eventId);
    const input = schema.parse(await request.json());
    const admin = createAdminClient();
    const { data: event } = await admin.from("events").select("id,status,rsvp_mode,rsvp_closes_at").eq("id", id).eq("status", "published").single();
    if (!event) return NextResponse.json({ error: "event_not_available" }, { status: 404 });
    if (event.rsvp_closes_at && new Date(event.rsvp_closes_at) < new Date()) return NextResponse.json({ error: "rsvp_closed" }, { status: 409 });

    let guest;
    if (event.rsvp_mode === "open") {
      const result = await admin.from("guests").upsert({ event_id: id, full_name: input.fullName, email: input.email.toLowerCase(), phone: input.phone }, { onConflict: "event_id,email" }).select("id,max_companions").single();
      guest = result.data;
    } else if (event.rsvp_mode === "guest_list") {
      const result = await admin.from("guests").select("id,max_companions").eq("event_id", id).ilike("email", input.email).single();
      guest = result.data;
    } else {
      if (!input.token) return NextResponse.json({ error: "guest_token_required" }, { status: 401 });
      const result = await admin.from("guests").select("id,max_companions").eq("event_id", id).eq("invitation_token_hash", hashGuestToken(input.token)).single();
      guest = result.data;
    }
    if (!guest) return NextResponse.json({ error: "guest_not_found" }, { status: 404 });
    if (input.companions.length > guest.max_companions) return NextResponse.json({ error: "companion_limit_exceeded", limit: guest.max_companions }, { status: 422 });

    const { error: rsvpError } = await admin.from("rsvps").upsert({
      event_id: id,
      guest_id: guest.id,
      status: input.attending ? "attending" : "declined",
      dietary_restrictions: input.dietaryRestrictions || null,
      message: input.message || null,
      responded_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }, { onConflict: "guest_id" });
    if (rsvpError) throw rsvpError;

    await admin.from("guest_companions").delete().eq("guest_id", guest.id);
    if (input.attending && input.companions.length) {
      const { error } = await admin.from("guest_companions").insert(input.companions.map((companion) => ({
        guest_id: guest.id,
        full_name: companion.fullName,
        dietary_restrictions: companion.dietaryRestrictions || null,
      })));
      if (error) throw error;
    }

    return NextResponse.json({ status: input.attending ? "attending" : "declined" });
  } catch (error) {
    return apiError(error);
  }
}
