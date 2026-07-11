import type { Metadata } from "next";
import { createUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { TeamManager, type TeamMemberRow, type PendingInvitationRow } from "@/components/team/team-manager";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Equipo" };

export default async function TeamPage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);

  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: membership } = await supabase
    .from("host_members")
    .select("host_id, role")
    .eq("user_id", user!.id)
    .limit(1)
    .maybeSingle();

  const isOwner = membership?.role === "owner";

  const { data: members } = await supabase
    .from("host_members")
    .select("user_id, role, created_at")
    .eq("host_id", membership!.host_id)
    .order("created_at");

  // Other members' profiles/emails aren't visible under RLS (profiles are
  // self-only), so enrich server-side after membership is proven above.
  const admin = createAdminClient();
  const rows: TeamMemberRow[] = await Promise.all(
    (members ?? []).map(async (m) => {
      const [{ data: profile }, { data: authUser }] = await Promise.all([
        admin.from("profiles").select("display_name").eq("id", m.user_id).maybeSingle(),
        admin.auth.admin.getUserById(m.user_id),
      ]);
      return {
        userId: m.user_id,
        name: profile?.display_name ?? null,
        email: authUser?.user?.email ?? null,
        role: m.role as "owner" | "collaborator",
        isSelf: m.user_id === user!.id,
      };
    }),
  );

  let pending: PendingInvitationRow[] = [];
  if (isOwner) {
    const { data: invitations } = await supabase
      .from("host_invitations")
      .select("id, email, expires_at")
      .eq("host_id", membership!.host_id)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at");
    pending = (invitations ?? []).map((i) => ({
      id: i.id,
      email: i.email,
      expiresAt: i.expires_at,
    }));
  }

  return (
    <TeamManager
      dict={dict.team}
      locale={locale}
      isOwner={isOwner}
      members={rows}
      pending={pending}
    />
  );
}
