import type { SupabaseClient } from "@supabase/supabase-js";

export interface EventMetrics {
  invited: number;
  attending: number;
  declined: number;
  pending: number;
  companions: number;
  /** attending guests + their companions */
  headcount: number;
  /** 0–100 */
  responseRate: number;
  checkins: number;
  photosPending: number;
  photosApproved: number;
  remindersSent: number;
  costTotalCents: number;
  /** null when the denominator is zero */
  costPerConfirmedCents: number | null;
  costPerAttendeeCents: number | null;
}

/**
 * All metrics computed from source tables in parallel, scoped by the caller's
 * RLS visibility (host members only see their own events' data).
 */
export async function getEventMetrics(
  supabase: SupabaseClient,
  eventId: string,
): Promise<EventMetrics> {
  const [guests, rsvps, companions, checkins, photosPending, photosApproved, reminders, costs] =
    await Promise.all([
      supabase.from("guests").select("*", { head: true, count: "exact" }).eq("event_id", eventId),
      supabase.from("rsvps").select("status").eq("event_id", eventId),
      supabase
        .from("guest_companions")
        .select("*, guests!inner(event_id)", { head: true, count: "exact" })
        .eq("guests.event_id", eventId),
      supabase.from("checkins").select("*", { head: true, count: "exact" }).eq("event_id", eventId),
      supabase
        .from("event_photos")
        .select("*", { head: true, count: "exact" })
        .eq("event_id", eventId)
        .eq("status", "pending"),
      supabase
        .from("event_photos")
        .select("*", { head: true, count: "exact" })
        .eq("event_id", eventId)
        .eq("status", "approved"),
      supabase
        .from("communication_events")
        .select("*", { head: true, count: "exact" })
        .eq("event_id", eventId)
        .like("template_key", "reminder%"),
      supabase.from("event_cost_items").select("amount_cents").eq("event_id", eventId),
    ]);

  const invited = guests.count ?? 0;
  const attending = (rsvps.data ?? []).filter((r) => r.status === "attending").length;
  const declined = (rsvps.data ?? []).filter((r) => r.status === "declined").length;
  const pending = Math.max(invited - attending - declined, 0);
  const companionCount = companions.count ?? 0;
  const headcount = attending + companionCount;
  const checkinCount = checkins.count ?? 0;
  const costTotalCents = (costs.data ?? []).reduce((sum, item) => sum + (item.amount_cents ?? 0), 0);

  return {
    invited,
    attending,
    declined,
    pending,
    companions: companionCount,
    headcount,
    responseRate: invited > 0 ? Math.round(((attending + declined) / invited) * 100) : 0,
    checkins: checkinCount,
    photosPending: photosPending.count ?? 0,
    photosApproved: photosApproved.count ?? 0,
    remindersSent: reminders.count ?? 0,
    costTotalCents,
    costPerConfirmedCents: headcount > 0 ? Math.round(costTotalCents / headcount) : null,
    costPerAttendeeCents: checkinCount > 0 ? Math.round(costTotalCents / checkinCount) : null,
  };
}
