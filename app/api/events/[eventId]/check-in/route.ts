import { NextResponse } from "next/server";
import { z } from "zod";
import { createUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashGuestToken } from "@/lib/guest-token";
import { apiError } from "@/lib/http";

const schema = z
  .object({
    /** Guest pass token (QR scan path). */
    token: z.string().min(24).max(300).optional(),
    /** Manual path: explicit guest or companion. */
    guestId: z.uuid().optional(),
    companionId: z.uuid().optional(),
    method: z.enum(["qr", "manual"]).default("manual"),
    undo: z.boolean().default(false),
  })
  .refine((v) => v.token || v.guestId || v.companionId, { message: "target_required" });

/**
 * Member-only check-in endpoint. Authorization = the caller's own RLS
 * visibility of the event; the unique constraint on (event_id, guest_id,
 * companion_id) makes double check-ins impossible at the database level.
 */
export async function POST(request: Request, context: { params: Promise<{ eventId: string }> }) {
  try {
    const { eventId } = await context.params;
    const id = z.uuid().parse(eventId);
    const input = schema.parse(await request.json());

    const supabase = await createUserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    // Non-members see zero rows here → 404 without leaking existence.
    const { data: event } = await supabase.from("events").select("id").eq("id", id).maybeSingle();
    if (!event) return NextResponse.json({ error: "not_found" }, { status: 404 });

    // Resolve the target guest.
    let guestId = input.guestId ?? null;
    if (input.token) {
      const { data: guest } = await supabase
        .from("guests")
        .select("id")
        .eq("event_id", id)
        .eq("invitation_token_hash", hashGuestToken(input.token))
        .maybeSingle();
      if (!guest) return NextResponse.json({ error: "guest_not_found" }, { status: 404 });
      guestId = guest.id;
    }

    if (input.undo) {
      const target = input.companionId
        ? { companion_id: input.companionId }
        : { guest_id: guestId };
      const { data: removed } = await supabase
        .from("checkins")
        .delete()
        .eq("event_id", id)
        .match(target)
        .select("id, guest_id, companion_id")
        .maybeSingle();
      if (!removed) return NextResponse.json({ error: "not_checked_in" }, { status: 404 });

      const admin = createAdminClient();
      await admin.from("audit_logs").insert({
        actor_user_id: user.id,
        event_id: id,
        action: "checkin.reverted",
        target_type: input.companionId ? "guest_companion" : "guest",
        target_id: input.companionId ?? guestId,
        data: { checkin_id: removed.id },
      });
      return NextResponse.json({ status: "reverted" });
    }

    if (!input.companionId && !guestId) {
      return NextResponse.json({ error: "target_required" }, { status: 400 });
    }
    const insert: {
      event_id: string;
      method: "qr" | "manual";
      checked_in_by: string;
      guest_id?: string;
      companion_id?: string;
    } = { event_id: id, method: input.method, checked_in_by: user.id };
    if (input.companionId) insert.companion_id = input.companionId;
    else insert.guest_id = guestId!;

    const { data: checkin, error } = await supabase
      .from("checkins")
      .insert(insert)
      .select("id, checked_in_at")
      .single();

    if (error) {
      // 23505 = unique violation → already checked in; return the original time.
      if (error.code === "23505") {
        const { data: existing } = await supabase
          .from("checkins")
          .select("checked_in_at")
          .eq("event_id", id)
          .match(input.companionId ? { companion_id: input.companionId } : { guest_id: guestId })
          .maybeSingle();
        return NextResponse.json(
          { status: "already_checked_in", checked_in_at: existing?.checked_in_at ?? null },
          { status: 409 },
        );
      }
      throw error;
    }

    return NextResponse.json({
      status: "checked_in",
      checkin_id: checkin.id,
      checked_in_at: checkin.checked_in_at,
      guest_id: guestId,
      companion_id: input.companionId ?? null,
    });
  } catch (error) {
    return apiError(error);
  }
}
