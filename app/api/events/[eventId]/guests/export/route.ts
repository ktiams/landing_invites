import { NextResponse } from "next/server";
import { z } from "zod";
import { createUserClient } from "@/lib/supabase/server";

function csvCell(value: string | number | null | undefined): string {
  const s = String(value ?? "");
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Guest list export. Auth: the user's own RLS visibility (members only). */
export async function GET(_request: Request, context: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await context.params;
  if (!z.uuid().safeParse(eventId).success) {
    return NextResponse.json({ error: "invalid_event" }, { status: 400 });
  }

  const supabase = await createUserClient();
  // Non-members match zero rows on the event itself → 404, no data leak.
  const { data: event } = await supabase
    .from("events")
    .select("id, title")
    .eq("id", eventId)
    .maybeSingle();
  if (!event) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const { data: guests } = await supabase
    .from("guests")
    .select("full_name, email, phone, max_companions, rsvps(status), guest_companions(full_name)")
    .eq("event_id", eventId)
    .order("full_name");

  const header = "nombre,email,telefono,acompanantes_max,rsvp,acompanantes";
  const lines = (guests ?? []).map((g) => {
    const rsvp = Array.isArray(g.rsvps) ? g.rsvps[0] : g.rsvps;
    const companions = (g.guest_companions ?? []).map((c) => c.full_name).join(" | ");
    return [
      csvCell(g.full_name),
      csvCell(g.email),
      csvCell(g.phone),
      csvCell(g.max_companions),
      csvCell(rsvp?.status ?? "pending"),
      csvCell(companions),
    ].join(",");
  });

  const filename = `invitados-${event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}.csv`;
  return new NextResponse("﻿" + [header, ...lines].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
