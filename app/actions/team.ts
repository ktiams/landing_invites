"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashGuestToken } from "@/lib/guest-token";
import { getServerEnv } from "@/lib/env";

const INVITATION_DAYS = 7;
const MAX_COLLABORATORS = 2;

export type InviteResult = { ok: boolean; link?: string; error?: string };

/**
 * Create a collaborator invitation. Owner-only by RLS on host_invitations.
 * Returns the acceptance link exactly once; only the token hash is stored.
 */
export async function inviteCollaborator(formData: FormData): Promise<InviteResult> {
  const email = z.email().max(254).safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return { ok: false, error: "invalid" };

  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const { data: host } = await supabase
    .from("hosts")
    .select("id")
    .eq("owner_user_id", user.id)
    .maybeSingle();
  if (!host) return { ok: false, error: "unauthorized" };

  // Capacity check: current collaborators + live invitations.
  const [{ count: collaborators }, { count: pendingInvites }] = await Promise.all([
    supabase
      .from("host_members")
      .select("*", { head: true, count: "exact" })
      .eq("host_id", host.id)
      .eq("role", "collaborator"),
    supabase
      .from("host_invitations")
      .select("*", { head: true, count: "exact" })
      .eq("host_id", host.id)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString()),
  ]);
  if ((collaborators ?? 0) + (pendingInvites ?? 0) >= MAX_COLLABORATORS) {
    return { ok: false, error: "limit" };
  }

  const token = randomBytes(24).toString("base64url");
  const { error } = await supabase.from("host_invitations").insert({
    host_id: host.id,
    email: email.data,
    token_hash: hashGuestToken(token),
    invited_by: user.id,
    expires_at: new Date(Date.now() + INVITATION_DAYS * 86400000).toISOString(),
  });
  if (error) return { ok: false, error: "generic" };

  const admin = createAdminClient();
  await admin.from("audit_logs").insert({
    actor_user_id: user.id,
    host_id: host.id,
    action: "team.invitation_created",
    target_type: "host_invitation",
    data: { email: email.data },
  });

  revalidatePath("/dashboard/team");
  return {
    ok: true,
    link: `${getServerEnv().NEXT_PUBLIC_APP_URL}/dashboard/team/invitations/${token}`,
  };
}

export type TeamActionResult = { ok: boolean; error?: string };

export async function revokeInvitation(invitationId: string): Promise<TeamActionResult> {
  if (!z.uuid().safeParse(invitationId).success) return { ok: false, error: "invalid" };
  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const { data: revoked } = await supabase
    .from("host_invitations")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", invitationId)
    .is("accepted_at", null)
    .select("host_id, email")
    .maybeSingle();
  if (!revoked) return { ok: false, error: "generic" };

  const admin = createAdminClient();
  await admin.from("audit_logs").insert({
    actor_user_id: user.id,
    host_id: revoked.host_id,
    action: "team.invitation_revoked",
    target_type: "host_invitation",
    target_id: invitationId,
    data: { email: revoked.email },
  });

  revalidatePath("/dashboard/team");
  return { ok: true };
}

export async function removeCollaborator(memberUserId: string): Promise<TeamActionResult> {
  if (!z.uuid().safeParse(memberUserId).success) return { ok: false, error: "invalid" };
  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "unauthorized" };
  if (memberUserId === user.id) return { ok: false, error: "invalid" };

  const { data: host } = await supabase
    .from("hosts")
    .select("id")
    .eq("owner_user_id", user.id)
    .maybeSingle();
  if (!host) return { ok: false, error: "unauthorized" };

  // RLS members_owner_write restricts this to the host owner.
  const { error } = await supabase
    .from("host_members")
    .delete()
    .eq("host_id", host.id)
    .eq("user_id", memberUserId)
    .eq("role", "collaborator");
  if (error) return { ok: false, error: "generic" };

  const admin = createAdminClient();
  await admin.from("audit_logs").insert({
    actor_user_id: user.id,
    host_id: host.id,
    action: "team.collaborator_removed",
    target_type: "host_member",
    target_id: memberUserId,
  });

  revalidatePath("/dashboard/team");
  return { ok: true };
}
