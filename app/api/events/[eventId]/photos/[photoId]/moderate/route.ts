import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { createUserClient } from "@/lib/supabase/server";

const schema = z.object({ action: z.enum(["approve", "reject"]) });

export async function POST(request: Request, context: { params: Promise<{ eventId: string; photoId: string }> }) {
  try {
    const { eventId, photoId } = await context.params;
    const eventUuid = z.uuid().parse(eventId);
    const photoUuid = z.uuid().parse(photoId);
    const input = schema.parse(await request.json());
    const userClient = await createUserClient();
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    const admin = createAdminClient();
    const { data: event } = await admin.from("events").select("host_id").eq("id", eventUuid).single();
    const { data: member } = event ? await admin.from("host_members").select("role").eq("host_id", event.host_id).eq("user_id", user.id).maybeSingle() : { data: null };
    if (!event || !member) return NextResponse.json({ error: "forbidden" }, { status: 403 });
    const { data, error } = await admin.from("event_photos").update({
      status: input.action === "approve" ? "approved" : "rejected",
      moderated_by: user.id,
      moderated_at: new Date().toISOString(),
    }).eq("id", photoUuid).eq("event_id", eventUuid).eq("status", "pending").select("id,status").single();
    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    return apiError(error);
  }
}
