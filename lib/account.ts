import type { SupabaseClient, User } from "@supabase/supabase-js";

/**
 * Idempotent self-service account provisioning, executed with the user's own
 * client so RLS validates every write (profiles_self / hosts_admin_write /
 * members_owner_write all check auth.uid()).
 *
 * Returns whether the user still needs onboarding (no display name yet).
 */
export async function ensureAccount(
  supabase: SupabaseClient,
  user: User,
): Promise<{ needsOnboarding: boolean }> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    // Seed the profile from OAuth metadata when available (e.g. Google name).
    const metaName =
      (user.user_metadata?.full_name as string | undefined) ??
      (user.user_metadata?.name as string | undefined) ??
      null;
    await supabase.from("profiles").insert({ id: user.id, display_name: metaName });
  }

  const { data: membership } = await supabase
    .from("host_members")
    .select("host_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership) {
    const { data: host } = await supabase
      .from("hosts")
      .insert({ owner_user_id: user.id })
      .select("id")
      .single();
    if (host) {
      await supabase.from("host_members").insert({
        host_id: host.id,
        user_id: user.id,
        role: "owner",
      });
    }
  }

  const displayName = profile?.display_name ?? null;
  return { needsOnboarding: !displayName };
}
