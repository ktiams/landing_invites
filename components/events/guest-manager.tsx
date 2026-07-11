"use client";

import { useRef, useState, useTransition } from "react";
import { Check, Copy, Download, Link2, Loader2, Plus, Trash2, Upload, Users } from "lucide-react";
import { addGuest, generateGuestLink, importGuestsCsv, removeGuest } from "@/app/actions/guests";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Dictionary } from "@/lib/i18n";

type GuestsDict = Dictionary["guests"];

export interface GuestRow {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  maxCompanions: number;
  hasToken: boolean;
  rsvpStatus: "pending" | "attending" | "declined";
}

const RSVP_BADGE: Record<GuestRow["rsvpStatus"], "outline" | "sage" | "blush"> = {
  pending: "outline",
  attending: "sage",
  declined: "blush",
};

export function GuestManager({
  dict,
  eventId,
  guests,
}: {
  dict: GuestsDict;
  eventId: string;
  guests: GuestRow[];
}) {
  const [isPending, startTransition] = useTransition();
  const [addError, setAddError] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const addFormRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function submitAdd(formData: FormData) {
    setAddError(null);
    startTransition(async () => {
      const result = await addGuest(formData);
      if (!result.ok) {
        setAddError(result.error === "duplicate" ? dict.errors.duplicate : dict.errors.generic);
      } else {
        addFormRef.current?.reset();
      }
    });
  }

  function onGenerateLink(guestId: string) {
    startTransition(async () => {
      const result = await generateGuestLink(eventId, guestId);
      if (result.ok && result.link) {
        setLinks((prev) => ({ ...prev, [guestId]: result.link! }));
      }
    });
  }

  async function onCopy(guestId: string, link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(guestId);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard unavailable: the link is visible for manual copy.
    }
  }

  function onRemove(guestId: string) {
    if (confirmingId !== guestId) {
      setConfirmingId(guestId);
      setTimeout(() => setConfirmingId((c) => (c === guestId ? null : c)), 2500);
      return;
    }
    setConfirmingId(null);
    startTransition(async () => {
      await removeGuest(eventId, guestId);
    });
  }

  function onImportFile(file: File) {
    setImportNotice(null);
    const formData = new FormData();
    formData.set("file", file);
    startTransition(async () => {
      const result = await importGuestsCsv(eventId, formData);
      if (!result.ok) {
        setImportNotice(result.error === "importEmpty" ? dict.errors.importEmpty : dict.errors.generic);
      } else {
        setImportNotice(
          dict.csv.result
            .replace("{ok}", String(result.imported ?? 0))
            .replace("{skipped}", String(result.skipped ?? 0)),
        );
      }
      if (fileRef.current) fileRef.current.value = "";
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl text-ink">{dict.title}</h1>
        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportFile(file);
            }}
          />
          <Button variant="outline" size="sm" disabled={isPending} onClick={() => fileRef.current?.click()}>
            <Upload />
            {isPending ? dict.csv.importing : dict.csv.import}
          </Button>
          <a
            href={`/api/events/${eventId}/guests/export`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
            download
          >
            <Download />
            {dict.csv.export}
          </a>
        </div>
      </div>
      <p className="mt-1 text-xs text-muted">{dict.csv.template}</p>
      {importNotice && (
        <p role="status" className="mt-2 rounded-lg bg-sage-100 px-3.5 py-2 text-sm text-sage-800">
          {importNotice}
        </p>
      )}

      {/* Add guest */}
      <form
        ref={addFormRef}
        action={submitAdd}
        className="mt-6 grid items-end gap-3 rounded-2xl border border-line/80 bg-surface p-5 shadow-[var(--shadow-soft)] sm:grid-cols-[1.3fr_1.3fr_1fr_auto_auto]"
      >
        <input type="hidden" name="eventId" value={eventId} />
        <div>
          <Label htmlFor="guest-name">{dict.add.fullName}</Label>
          <Input id="guest-name" name="fullName" minLength={2} maxLength={150} required />
        </div>
        <div>
          <Label htmlFor="guest-email">{dict.add.email}</Label>
          <Input id="guest-email" name="email" type="email" maxLength={254} />
        </div>
        <div>
          <Label htmlFor="guest-phone">{dict.add.phone}</Label>
          <Input id="guest-phone" name="phone" type="tel" maxLength={30} />
        </div>
        <div>
          <Label htmlFor="guest-companions">{dict.add.maxCompanions}</Label>
          <Input
            id="guest-companions"
            name="maxCompanions"
            type="number"
            min={0}
            max={20}
            defaultValue={0}
            className="w-24"
          />
        </div>
        <Button type="submit" disabled={isPending} className="h-11">
          {isPending ? <Loader2 className="animate-spin" /> : <Plus />}
          {isPending ? dict.add.adding : dict.add.submit}
        </Button>
      </form>
      {addError && (
        <p role="alert" className="mt-2 rounded-lg bg-danger-soft px-3.5 py-2 text-sm text-danger">
          {addError}
        </p>
      )}

      {/* Guest table */}
      {!guests.length ? (
        <div className="mt-10 flex flex-col items-center rounded-[2rem] border border-dashed border-sage-300 bg-sage-50/40 px-6 py-16 text-center">
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-sage-100 text-sage-600">
            <Users className="size-7" />
          </span>
          <p className="mt-5 max-w-sm text-muted">{dict.empty}</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-line/80 bg-surface shadow-[var(--shadow-soft)]">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-line/70 text-2xs uppercase tracking-widest text-muted">
                <th className="px-5 py-3.5 font-semibold">{dict.table.name}</th>
                <th className="px-5 py-3.5 font-semibold">{dict.table.contact}</th>
                <th className="px-5 py-3.5 font-semibold">{dict.table.companions}</th>
                <th className="px-5 py-3.5 font-semibold">{dict.table.rsvp}</th>
                <th className="px-5 py-3.5 font-semibold">{dict.table.link}</th>
                <th className="px-5 py-3.5" />
              </tr>
            </thead>
            <tbody>
              {guests.map((guest) => {
                const link = links[guest.id];
                return (
                  <tr key={guest.id} className="border-b border-line/50 last:border-0">
                    <td className="px-5 py-3.5 font-medium text-ink">{guest.fullName}</td>
                    <td className="px-5 py-3.5 text-muted">
                      {guest.email && <span className="block">{guest.email}</span>}
                      {guest.phone && <span className="block text-xs">{guest.phone}</span>}
                      {!guest.email && !guest.phone && "—"}
                    </td>
                    <td className="px-5 py-3.5 text-ink-soft">+{guest.maxCompanions}</td>
                    <td className="px-5 py-3.5">
                      <Badge variant={RSVP_BADGE[guest.rsvpStatus]}>{dict.rsvpStatus[guest.rsvpStatus]}</Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      {link ? (
                        <div className="max-w-56">
                          <div className="flex items-center gap-1.5">
                            <code className="truncate rounded bg-sand px-2 py-1 text-xs text-ink-soft">
                              {link.replace(/^https?:\/\//, "")}
                            </code>
                            <button
                              type="button"
                              onClick={() => onCopy(guest.id, link)}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-pill bg-sage-600 px-2.5 py-1 text-xs font-medium text-cream"
                            >
                              {copiedId === guest.id ? <Check className="size-3" /> : <Copy className="size-3" />}
                              {copiedId === guest.id ? dict.token.copied : dict.token.copy}
                            </button>
                          </div>
                          <p className="mt-1 text-2xs text-gold-700">{dict.token.hint}</p>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => onGenerateLink(guest.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-gold-600 hover:underline disabled:opacity-50"
                        >
                          <Link2 className="size-3.5" />
                          {guest.hasToken ? dict.token.regenerate : dict.token.generate}
                        </button>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => onRemove(guest.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1.5 text-xs font-medium transition-colors",
                          confirmingId === guest.id
                            ? "bg-danger text-cream"
                            : "text-muted hover:bg-danger-soft hover:text-danger",
                        )}
                      >
                        <Trash2 className="size-3.5" />
                        {confirmingId === guest.id ? dict.removeConfirm : dict.remove}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
