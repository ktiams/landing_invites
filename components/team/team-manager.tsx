"use client";

import { useRef, useState, useTransition } from "react";
import { Check, Copy, Loader2, Mail, ShieldCheck, Trash2, UserPlus, XCircle } from "lucide-react";
import { inviteCollaborator, removeCollaborator, revokeInvitation } from "@/app/actions/team";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";

type TeamDict = Dictionary["team"];

export interface TeamMemberRow {
  userId: string;
  name: string | null;
  email: string | null;
  role: "owner" | "collaborator";
  isSelf: boolean;
}

export interface PendingInvitationRow {
  id: string;
  email: string;
  expiresAt: string;
}

const MAX_COLLABORATORS = 2;

export function TeamManager({
  dict,
  locale,
  isOwner,
  members,
  pending,
}: {
  dict: TeamDict;
  locale: Locale;
  isOwner: boolean;
  members: TeamMemberRow[];
  pending: PendingInvitationRow[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const collaborators = members.filter((m) => m.role === "collaborator").length;
  const atLimit = collaborators + pending.length >= MAX_COLLABORATORS;

  const dateFmt = new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en-US", {
    dateStyle: "medium",
  });

  function submitInvite(formData: FormData) {
    setError(null);
    setInviteLink(null);
    startTransition(async () => {
      const result = await inviteCollaborator(formData);
      if (!result.ok) {
        setError(
          result.error === "limit" ? dict.errors.limit : dict.errors.generic,
        );
      } else if (result.link) {
        setInviteLink(result.link);
        formRef.current?.reset();
      }
    });
  }

  async function onCopy() {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Link stays visible for manual copy.
    }
  }

  function twoStep(id: string, run: () => Promise<unknown>) {
    if (confirmingId !== id) {
      setConfirmingId(id);
      setTimeout(() => setConfirmingId((c) => (c === id ? null : c)), 2500);
      return;
    }
    setConfirmingId(null);
    startTransition(async () => {
      await run();
    });
  }

  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-3xl text-ink">{dict.title}</h1>
      <p className="mt-1 text-sm text-muted">{dict.subtitle}</p>
      <p className="mt-3 inline-flex items-center gap-2 rounded-xl bg-lavender/40 px-3.5 py-2 text-xs text-[#5b4b7a]">
        <ShieldCheck className="size-4" />
        {dict.restrictions}
      </p>

      {/* Members */}
      <h2 className="mt-8 text-xs font-semibold uppercase tracking-widest text-muted">{dict.members}</h2>
      <ul className="mt-3 space-y-2.5">
        {members.map((member) => (
          <li
            key={member.userId}
            className="flex items-center justify-between gap-3 rounded-2xl border border-line/80 bg-surface px-5 py-4 shadow-[var(--shadow-soft)]"
          >
            <div className="min-w-0">
              <p className="truncate font-medium text-ink">
                {member.name ?? member.email ?? member.userId.slice(0, 8)}
                {member.isSelf && <span className="ml-1.5 text-xs text-muted">({dict.you})</span>}
              </p>
              {member.email && <p className="truncate text-xs text-muted">{member.email}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <Badge variant={member.role === "owner" ? "gold" : "sage"}>
                {member.role === "owner" ? dict.roleOwner : dict.roleCollaborator}
              </Badge>
              {isOwner && member.role === "collaborator" && (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => twoStep(member.userId, () => removeCollaborator(member.userId))}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1.5 text-xs font-medium transition-colors",
                    confirmingId === member.userId
                      ? "bg-danger text-cream"
                      : "text-muted hover:bg-danger-soft hover:text-danger",
                  )}
                >
                  <Trash2 className="size-3.5" />
                  {confirmingId === member.userId ? dict.removeConfirm : dict.remove}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {isOwner && (
        <>
          {/* Invite */}
          <h2 className="mt-8 text-xs font-semibold uppercase tracking-widest text-muted">
            {dict.invite.title}
          </h2>
          {atLimit ? (
            <p className="mt-3 rounded-xl bg-gold-50 px-4 py-3 text-sm text-gold-800">
              {dict.invite.limitReached}
            </p>
          ) : (
            <form
              ref={formRef}
              action={submitInvite}
              className="mt-3 flex flex-wrap items-end gap-3 rounded-2xl border border-line/80 bg-surface p-5 shadow-[var(--shadow-soft)]"
            >
              <div className="min-w-56 flex-1">
                <Label htmlFor="invite-email">{dict.invite.email}</Label>
                <Input id="invite-email" name="email" type="email" maxLength={254} required />
              </div>
              <Button type="submit" disabled={isPending} className="h-11">
                {isPending ? <Loader2 className="animate-spin" /> : <UserPlus />}
                {dict.invite.submit}
              </Button>
            </form>
          )}

          {error && (
            <p role="alert" className="mt-2 rounded-lg bg-danger-soft px-3.5 py-2 text-sm text-danger">
              {error}
            </p>
          )}

          {inviteLink && (
            <div className="mt-3 rounded-2xl border border-sage-300 bg-sage-50 p-4">
              <p className="text-sm font-medium text-sage-800">{dict.invite.linkReady}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <code className="max-w-full truncate rounded-lg bg-surface px-3 py-1.5 text-xs text-ink-soft">
                  {inviteLink}
                </code>
                <button
                  type="button"
                  onClick={onCopy}
                  className="inline-flex items-center gap-1.5 rounded-pill bg-sage-600 px-3 py-1.5 text-xs font-medium text-cream"
                >
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copied ? dict.invite.copied : dict.invite.copy}
                </button>
              </div>
            </div>
          )}

          {/* Pending invitations */}
          <h2 className="mt-8 text-xs font-semibold uppercase tracking-widest text-muted">
            {dict.pending.title}
          </h2>
          {!pending.length ? (
            <p className="mt-3 text-sm text-muted">{dict.pending.empty}</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {pending.map((invitation) => (
                <li
                  key={invitation.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line/80 bg-surface px-5 py-3.5 shadow-[var(--shadow-soft)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Mail className="size-4 shrink-0 text-muted" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{invitation.email}</p>
                      <p className="text-xs text-muted">
                        {dict.pending.expires} {dateFmt.format(new Date(invitation.expiresAt))}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => twoStep(invitation.id, () => revokeInvitation(invitation.id))}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-pill px-2.5 py-1.5 text-xs font-medium transition-colors",
                      confirmingId === invitation.id
                        ? "bg-danger text-cream"
                        : "text-muted hover:bg-danger-soft hover:text-danger",
                    )}
                  >
                    <XCircle className="size-3.5" />
                    {confirmingId === invitation.id ? dict.removeConfirm : dict.pending.revoke}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
