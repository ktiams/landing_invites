"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { EVENT_TYPES } from "@/lib/events";

const createEventSchema = z.object({
  eventType: z.enum(EVENT_TYPES),
  title: z.string().trim().min(2).max(120),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  timezone: z.string().min(1).max(64),
  venueName: z.string().trim().max(160).optional().or(z.literal("")),
  venueAddress: z.string().trim().max(300).optional().or(z.literal("")),
  locale: z.enum(["es", "en"]),
  rsvpMode: z.enum(["open", "guest_list", "unique_token"]),
  packageCode: z.enum(["simple", "luxe"]),
});

export type CreateEventState = { error: string | null };

/** Slugify a title: strip accents, keep [a-z0-9-], add a short random suffix for uniqueness. */
function makeSlug(title: string): string {
  const base = title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/, "");
  const suffix = Math.random().toString(36).slice(2, 7);
  return base ? `${base}-${suffix}` : `evento-${suffix}`;
}

/**
 * Interpret a wall-clock date+time as UTC. The timezone column preserves the
 * event's zone; reminder jobs (Fase 12) compute exact instants from it. This
 * conversion derives the UTC instant of the given wall time in that zone.
 */
function wallTimeToUtcIso(date: string, time: string, timeZone: string): string {
  const naive = new Date(`${date}T${time}:00Z`);
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(naive);
  const get = (type: string) => Number(formatted.find((p) => p.type === type)?.value ?? 0);
  const asIfUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") === 24 ? 0 : get("hour"), get("minute"), get("second"));
  const offset = asIfUtc - naive.getTime();
  return new Date(naive.getTime() - offset).toISOString();
}

export async function createEvent(
  _prev: CreateEventState,
  formData: FormData,
): Promise<CreateEventState> {
  const parsed = createEventSchema.safeParse({
    eventType: formData.get("eventType"),
    title: formData.get("title"),
    date: formData.get("date"),
    time: formData.get("time"),
    timezone: formData.get("timezone"),
    venueName: formData.get("venueName"),
    venueAddress: formData.get("venueAddress"),
    locale: formData.get("locale"),
    rsvpMode: formData.get("rsvpMode"),
    packageCode: formData.get("packageCode"),
  });
  if (!parsed.success) return { error: "invalid" };
  const input = parsed.data;

  let startsAt: string;
  try {
    startsAt = wallTimeToUtcIso(input.date, input.time, input.timezone);
  } catch {
    return { error: "invalid_date" };
  }
  if (new Date(startsAt).getTime() <= Date.now()) return { error: "invalid_date" };

  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("host_members")
    .select("host_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();
  if (!membership) return { error: "no_host" };

  const { data: pkg } = await supabase
    .from("packages")
    .select("id")
    .eq("code", input.packageCode)
    .eq("active", true)
    .single();

  // Retry once on the unlikely slug collision.
  let event: { id: string } | null = null;
  let lastError: string | null = null;
  for (let attempt = 0; attempt < 2 && !event; attempt++) {
    const { data, error } = await supabase
      .from("events")
      .insert({
        host_id: membership.host_id,
        package_id: pkg?.id ?? null,
        slug: makeSlug(input.title),
        title: input.title,
        status: "draft",
        rsvp_mode: input.rsvpMode,
        locale: input.locale,
        timezone: input.timezone,
        starts_at: startsAt,
        location_name: input.venueName || null,
        location_address: input.venueAddress || null,
      })
      .select("id")
      .single();
    if (data) event = data;
    else lastError = error?.message ?? "unknown";
  }
  if (!event) {
    console.error("createEvent failed:", lastError);
    return { error: "create_failed" };
  }

  await supabase.from("event_content").insert({
    event_id: event.id,
    content: { event_type: input.eventType },
    design: {},
  });

  // audit_logs RLS is read-only for members; writes go through the service role.
  const admin = createAdminClient();
  await admin.from("audit_logs").insert({
    actor_user_id: user.id,
    host_id: membership.host_id,
    event_id: event.id,
    action: "event.created",
    target_type: "event",
    target_id: event.id,
    data: { title: input.title, package: input.packageCode, rsvp_mode: input.rsvpMode },
  });

  redirect(`/dashboard/events/${event.id}`);
}
