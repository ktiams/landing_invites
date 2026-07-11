import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { createUserClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashGuestToken } from "@/lib/guest-token";
import { buttonVariants } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "Invitación de equipo",
  robots: { index: false, follow: false },
};

/**
 * Collaborator invitation acceptance. The route is session-protected by the
 * proxy; the invitee must be signed in with the invited email. The membership
 * insert goes through the service role (the invitee isn't a member yet, so
 * their own RLS can't create it) — after validating token, expiry and email.
 */
export default async function AcceptInvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const t = dict.team.accept;

  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const admin = createAdminClient();
  const { data: invitation } = await admin
    .from("host_invitations")
    .select("id, host_id, email, role, accepted_at, revoked_at, expires_at")
    .eq("token_hash", hashGuestToken(token))
    .maybeSingle();

  const valid =
    invitation &&
    !invitation.revoked_at &&
    new Date(invitation.expires_at) > new Date() &&
    (!invitation.accepted_at || invitation.accepted_at === null);

  if (!valid) {
    return <ResultCard tone="error" message={t.invalid} cta={dict.dashboard.title} />;
  }

  if ((user.email ?? "").toLowerCase() !== invitation.email.toLowerCase()) {
    return <ResultCard tone="error" message={t.wrongEmail} cta={dict.dashboard.title} />;
  }

  // Accept: membership + invitation flags + audit. The collaborator-limit
  // trigger still guards the insert at the database level.
  const { error: memberError } = await admin.from("host_members").insert({
    host_id: invitation.host_id,
    user_id: user.id,
    role: invitation.role,
  });
  // 23505 (already a member) is fine — treat as accepted.
  if (memberError && memberError.code !== "23505") {
    const message =
      memberError.message.includes("at most two") ? dict.team.errors.limit : dict.team.errors.generic;
    return <ResultCard tone="error" message={message} cta={dict.dashboard.title} />;
  }

  await admin
    .from("host_invitations")
    .update({ accepted_at: new Date().toISOString(), accepted_by: user.id })
    .eq("id", invitation.id)
    .is("accepted_at", null);

  await admin.from("audit_logs").insert({
    actor_user_id: user.id,
    host_id: invitation.host_id,
    action: "team.invitation_accepted",
    target_type: "host_invitation",
    target_id: invitation.id,
    data: { email: invitation.email },
  });

  return <ResultCard tone="success" message={t.success} cta={dict.dashboard.title} />;
}

function ResultCard({
  tone,
  message,
  cta,
}: {
  tone: "success" | "error";
  message: string;
  cta: string;
}) {
  return (
    <main className="flex min-h-[60vh] items-center justify-center px-5">
      <div className="max-w-sm rounded-[2rem] border border-line/80 bg-surface p-10 text-center shadow-[var(--shadow-card)]">
        {tone === "success" ? (
          <CheckCircle2 className="mx-auto size-12 text-sage-600" />
        ) : (
          <XCircle className="mx-auto size-12 text-danger" />
        )}
        <p className="mt-4 font-medium text-ink">{message}</p>
        <Link href="/dashboard" className={`${buttonVariants({ size: "md" })} mt-6`}>
          {cta}
        </Link>
      </div>
    </main>
  );
}
