import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createUserClient } from "@/lib/supabase/server";
import { GuestManager, type GuestRow } from "@/components/events/guest-manager";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Invitados" };

export default async function GuestsPage({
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

  const { data } = await supabase
    .from("guests")
    .select("id, full_name, email, phone, max_companions, invitation_token_hash, rsvps(status)")
    .eq("event_id", eventId)
    .order("created_at", { ascending: true });

  const guests: GuestRow[] = (data ?? []).map((g) => {
    const rsvp = Array.isArray(g.rsvps) ? g.rsvps[0] : g.rsvps;
    return {
      id: g.id,
      fullName: g.full_name,
      email: g.email,
      phone: g.phone,
      maxCompanions: g.max_companions,
      hasToken: Boolean(g.invitation_token_hash),
      rsvpStatus: (rsvp?.status ?? "pending") as GuestRow["rsvpStatus"],
    };
  });

  return <GuestManager dict={dict.guests} eventId={eventId} guests={guests} />;
}
