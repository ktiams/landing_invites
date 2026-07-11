"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createUserClient } from "@/lib/supabase/server";
import { ensureAccount } from "@/lib/account";

export async function signOut() {
  const supabase = await createUserClient();
  await supabase.auth.signOut();
  redirect("/");
}

const onboardingSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
});

export type OnboardingState = { error: string | null };

export async function completeOnboarding(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const parsed = onboardingSchema.safeParse({ displayName: formData.get("displayName") });
  if (!parsed.success) return { error: "invalid_name" };

  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Provision rows if the user landed here without passing through the callback.
  await ensureAccount(supabase, user);

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName, updated_at: new Date().toISOString() })
    .eq("id", user.id);
  if (profileError) return { error: "save_failed" };

  // Name the host after its owner by default (editable later in settings).
  await supabase
    .from("hosts")
    .update({ display_name: parsed.data.displayName, updated_at: new Date().toISOString() })
    .eq("owner_user_id", user.id)
    .is("display_name", null);

  redirect("/dashboard");
}
