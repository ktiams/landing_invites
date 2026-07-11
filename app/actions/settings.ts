"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createUserClient } from "@/lib/supabase/server";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";
import { cookies } from "next/headers";

const schema = z.object({
  displayName: z.string().trim().min(2).max(80),
  locale: z.enum(["es", "en"]),
  hostName: z.string().trim().min(2).max(120).optional().or(z.literal("")),
});

export type SettingsResult = { ok: boolean; error?: string };

export async function updateSettings(formData: FormData): Promise<SettingsResult> {
  const parsed = schema.safeParse({
    displayName: formData.get("displayName"),
    locale: formData.get("locale"),
    hostName: formData.get("hostName"),
  });
  if (!parsed.success) return { ok: false, error: "invalid" };
  const input = parsed.data;

  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      display_name: input.displayName,
      locale: input.locale,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);
  if (profileError) return { ok: false, error: "generic" };

  // Host rename is owner-only; RLS silently matches zero rows for collaborators.
  if (input.hostName) {
    await supabase
      .from("hosts")
      .update({ display_name: input.hostName, updated_at: new Date().toISOString() })
      .eq("owner_user_id", user.id);
  }

  // Keep the UI language in sync with the saved preference.
  if (isLocale(input.locale)) {
    const store = await cookies();
    store.set(LOCALE_COOKIE, input.locale, {
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
      sameSite: "lax",
    });
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
