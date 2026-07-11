import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createUserClient } from "@/lib/supabase/server";
import { CheckinConsole, type CheckinGuest } from "@/components/events/checkin-console";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Check-in" };

export default async function CheckinPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const locale = await getLocale();
  const dict = getDictionary(locale);

  const supabase = await createUserClient();
  const { data: event } = await supabase
    .from("events")
    .select("id")
    .eq("id", eventId)
    .maybeSingle();
  if (!event) notFound();

  const [{ data: guests }, { data: checkins }] = await Promise.all([
    supabase
      .from("guests")
      .select("id, full_name, rsvps(status), guest_companions(id, full_name)")
      .eq("event_id", eventId)
      .order("full_name"),
    supabase.from("checkins").select("guest_id, companion_id, checked_in_at").eq("event_id", eventId),
  ]);

  const byGuest = new Map<string, string>();
  const byCompanion = new Map<string, string>();
  for (const c of checkins ?? []) {
    if (c.guest_id) byGuest.set(c.guest_id, c.checked_in_at);
    if (c.companion_id) byCompanion.set(c.companion_id, c.checked_in_at);
  }

  const rows: CheckinGuest[] = (guests ?? []).map((g) => {
    const rsvp = Array.isArray(g.rsvps) ? g.rsvps[0] : g.rsvps;
    return {
      id: g.id,
      fullName: g.full_name,
      rsvpStatus: (rsvp?.status ?? "pending") as CheckinGuest["rsvpStatus"],
      checkedInAt: byGuest.get(g.id) ?? null,
      companions: (g.guest_companions ?? []).map((c) => ({
        id: c.id,
        fullName: c.full_name,
        checkedInAt: byCompanion.get(c.id) ?? null,
      })),
    };
  });

  return <CheckinConsole dict={dict.checkin} locale={locale} eventId={eventId} guests={rows} />;
}
