"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createUserClient } from "@/lib/supabase/server";
import { hashGuestToken } from "@/lib/guest-token";
import { getServerEnv } from "@/lib/env";

/*
 * All writes run through the user's RLS-scoped client: guests_event_members
 * grants host members full CRUD, and non-members simply match zero rows.
 */

const guestSchema = z.object({
  eventId: z.uuid(),
  fullName: z.string().trim().min(2).max(150),
  email: z.email().max(254).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  maxCompanions: z.coerce.number().int().min(0).max(20),
});

export type GuestActionResult = { ok: boolean; error?: string };

export async function addGuest(formData: FormData): Promise<GuestActionResult> {
  const parsed = guestSchema.safeParse({
    eventId: formData.get("eventId"),
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    maxCompanions: formData.get("maxCompanions") || 0,
  });
  if (!parsed.success) return { ok: false, error: "invalid" };
  const input = parsed.data;

  const supabase = await createUserClient();
  const { error } = await supabase.from("guests").insert({
    event_id: input.eventId,
    full_name: input.fullName,
    email: input.email ? input.email.toLowerCase() : null,
    phone: input.phone || null,
    max_companions: input.maxCompanions,
  });
  if (error) {
    return { ok: false, error: error.code === "23505" ? "duplicate" : "generic" };
  }
  revalidatePath(`/dashboard/events/${input.eventId}/guests`);
  return { ok: true };
}

export async function removeGuest(eventId: string, guestId: string): Promise<GuestActionResult> {
  if (!z.uuid().safeParse(eventId).success || !z.uuid().safeParse(guestId).success) {
    return { ok: false, error: "invalid" };
  }
  const supabase = await createUserClient();
  const { error } = await supabase.from("guests").delete().eq("id", guestId).eq("event_id", eventId);
  if (error) return { ok: false, error: "generic" };
  revalidatePath(`/dashboard/events/${eventId}/guests`);
  return { ok: true };
}

export type TokenResult = { ok: boolean; link?: string; error?: string };

/**
 * Generate (or rotate) a guest's personal invitation link. Only the SHA-256
 * hash is stored; the plaintext link is returned exactly once.
 */
export async function generateGuestLink(eventId: string, guestId: string): Promise<TokenResult> {
  if (!z.uuid().safeParse(eventId).success || !z.uuid().safeParse(guestId).success) {
    return { ok: false, error: "invalid" };
  }
  const supabase = await createUserClient();

  const { data: event } = await supabase
    .from("events")
    .select("slug")
    .eq("id", eventId)
    .maybeSingle();
  if (!event) return { ok: false, error: "generic" };

  const token = randomBytes(24).toString("base64url");
  const { error, data } = await supabase
    .from("guests")
    .update({ invitation_token_hash: hashGuestToken(token), updated_at: new Date().toISOString() })
    .eq("id", guestId)
    .eq("event_id", eventId)
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false, error: "generic" };

  const base = getServerEnv().NEXT_PUBLIC_APP_URL;
  revalidatePath(`/dashboard/events/${eventId}/guests`);
  return { ok: true, link: `${base}/e/${event.slug}/rsvp?t=${token}` };
}

const MAX_IMPORT_ROWS = 500;

export type ImportResult = { ok: boolean; imported?: number; skipped?: number; error?: string };

/**
 * CSV import: name,email,phone,companions — header row optional, comma or
 * semicolon separated. Invalid rows are skipped, duplicates (by email) are
 * upserted.
 */
export async function importGuestsCsv(eventId: string, formData: FormData): Promise<ImportResult> {
  if (!z.uuid().safeParse(eventId).success) return { ok: false, error: "invalid" };
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: "invalid" };
  const text = (await file.text()).slice(0, 1_000_000);

  const rows = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split(/[,;]/).map((cell) => cell.trim().replace(/^"|"$/g, "")));

  const guests: Array<{ full_name: string; email: string | null; phone: string | null; max_companions: number }> = [];
  let skipped = 0;
  for (const cells of rows.slice(0, MAX_IMPORT_ROWS + 1)) {
    const [name, email, phone, companions] = cells;
    // Skip a header row.
    if (/^(nombre|name|full ?name)$/i.test(name ?? "")) continue;
    if (!name || name.length < 2 || name.length > 150) {
      skipped++;
      continue;
    }
    const parsedEmail = email && z.email().safeParse(email).success ? email.toLowerCase() : null;
    if (email && !parsedEmail) {
      skipped++;
      continue;
    }
    const max = Math.min(Math.max(parseInt(companions ?? "0", 10) || 0, 0), 20);
    guests.push({ full_name: name, email: parsedEmail, phone: phone || null, max_companions: max });
  }
  if (!guests.length) return { ok: false, error: "importEmpty" };

  const supabase = await createUserClient();
  const withEmail = guests.filter((g) => g.email);
  const withoutEmail = guests.filter((g) => !g.email);

  let imported = 0;
  if (withEmail.length) {
    const { error, count } = await supabase
      .from("guests")
      .upsert(
        withEmail.map((g) => ({ event_id: eventId, ...g })),
        { onConflict: "event_id,email", count: "exact" },
      );
    if (error) return { ok: false, error: "generic" };
    imported += count ?? withEmail.length;
  }
  if (withoutEmail.length) {
    const { error, count } = await supabase
      .from("guests")
      .insert(withoutEmail.map((g) => ({ event_id: eventId, ...g })), { count: "exact" });
    if (error) return { ok: false, error: "generic" };
    imported += count ?? withoutEmail.length;
  }

  revalidatePath(`/dashboard/events/${eventId}/guests`);
  return { ok: true, imported, skipped };
}
