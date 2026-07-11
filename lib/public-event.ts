import { createAdminClient } from "@/lib/supabase/admin";
import { createUserClient } from "@/lib/supabase/server";
import type { EventType } from "@/lib/events";

/**
 * Public, guest-safe projection of an event. Anonymous visitors cannot pass
 * RLS, so lookups run through the service role — ONLY these fields ever leave
 * the server, and never guest PII.
 */
export interface PublicEvent {
  id: string;
  slug: string;
  title: string;
  status: "published" | "completed" | "cancelled";
  locale: "es" | "en";
  timezone: string;
  starts_at: string;
  rsvp_mode: "open" | "guest_list" | "unique_token";
  rsvp_closes_at: string | null;
  location_name: string | null;
  location_address: string | null;
  content: {
    event_type?: EventType;
    dress_code?: string;
    agenda?: Array<{ time?: string; label: string }>;
    notes?: string;
  };
  design: Record<string, unknown>;
  /** True when a host member is previewing a not-yet-published event. */
  isPreview: boolean;
}

const PUBLIC_STATUSES = ["published", "completed", "cancelled"] as const;

const EVENT_FIELDS =
  "id, slug, title, status, locale, timezone, starts_at, rsvp_mode, rsvp_closes_at, location_name, location_address";

type EventRow = {
  id: string;
  slug: string;
  title: string;
  status: string;
  locale: string;
  timezone: string;
  starts_at: string;
  rsvp_mode: string;
  rsvp_closes_at: string | null;
  location_name: string | null;
  location_address: string | null;
};

async function loadContent(eventId: string): Promise<Pick<PublicEvent, "content" | "design">> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("event_content")
    .select("content, design")
    .eq("event_id", eventId)
    .maybeSingle();
  return {
    content: (data?.content ?? {}) as PublicEvent["content"],
    design: (data?.design ?? {}) as Record<string, unknown>,
  };
}

function toPublicEvent(row: EventRow, extra: Pick<PublicEvent, "content" | "design">, isPreview: boolean): PublicEvent {
  return {
    ...row,
    status: (PUBLIC_STATUSES as readonly string[]).includes(row.status)
      ? (row.status as PublicEvent["status"])
      : "published",
    locale: row.locale === "en" ? "en" : "es",
    rsvp_mode: row.rsvp_mode as PublicEvent["rsvp_mode"],
    ...extra,
    isPreview,
  };
}

/**
 * Resolve an event landing by slug.
 * - Publicly visible statuses are served to anyone.
 * - Other statuses are served ONLY to authenticated host members (draft
 *   preview), verified through the user's own RLS-scoped client.
 */
export async function getPublicEventBySlug(slug: string): Promise<PublicEvent | null> {
  const admin = createAdminClient();
  const { data: row } = await admin
    .from("events")
    .select(EVENT_FIELDS)
    .eq("slug", slug)
    .maybeSingle<EventRow>();
  if (!row) return null;

  const isPublic = (PUBLIC_STATUSES as readonly string[]).includes(row.status);
  if (isPublic) {
    return toPublicEvent(row, await loadContent(row.id), false);
  }

  // Not public: allow host members to preview via their own RLS visibility.
  const supabase = await createUserClient();
  const { data: visible } = await supabase.from("events").select("id").eq("id", row.id).maybeSingle();
  if (!visible) return null;

  return toPublicEvent(row, await loadContent(row.id), true);
}
