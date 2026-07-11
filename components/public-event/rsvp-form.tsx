"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2, PartyPopper, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Dictionary } from "@/lib/i18n";

type RsvpDict = Dictionary["publicEvent"]["rsvp"];

interface Companion {
  fullName: string;
}

export function RsvpForm({
  dict,
  eventId,
  slug,
  token,
}: {
  dict: RsvpDict;
  eventId: string;
  slug: string;
  /** Personal invitation token from the guest's unique link (?t=…). */
  token?: string;
}) {
  const [attending, setAttending] = useState<boolean | null>(null);
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<"attending" | "declined" | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (attending === null) return;
    setError(null);
    setSubmitting(true);

    const form = new FormData(e.currentTarget);
    const payload = {
      fullName: String(form.get("fullName") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      attending,
      dietaryRestrictions: String(form.get("dietary") ?? "").trim() || undefined,
      message: String(form.get("message") ?? "").trim() || undefined,
      token: token || undefined,
      companions: attending
        ? companions
            .map((c) => ({ fullName: c.fullName.trim() }))
            .filter((c) => c.fullName.length >= 2)
        : [],
    };

    try {
      const res = await fetch(`/api/events/${eventId}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => ({}))) as { status?: string; error?: string };
      if (!res.ok) {
        const key = (body.error ?? "generic") as keyof RsvpDict["errors"];
        setError(dict.errors[key] ?? dict.errors.generic);
        return;
      }
      setResult(body.status === "attending" ? "attending" : "declined");
    } catch {
      setError(dict.errors.generic);
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="py-8 text-center">
        <span className="inline-flex size-16 items-center justify-center rounded-full bg-sage-100 text-sage-600">
          {result === "attending" ? <PartyPopper className="size-8" /> : <Check className="size-8" />}
        </span>
        <p className="mt-5 font-serif text-2xl text-ink">
          {result === "attending" ? dict.successAttending : dict.successDeclined}
        </p>
        <Link
          href={`/e/${slug}`}
          className="mt-6 inline-block text-sm font-medium text-gold-600 hover:underline"
        >
          {dict.backToEvent}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 text-left">
      {/* Attending toggle */}
      <div className="grid grid-cols-2 gap-3">
        {([true, false] as const).map((value) => (
          <button
            key={String(value)}
            type="button"
            onClick={() => setAttending(value)}
            aria-pressed={attending === value}
            className={cn(
              "rounded-2xl border px-4 py-4 text-center text-sm font-medium transition-all",
              attending === value
                ? value
                  ? "border-sage-500 bg-sage-50 text-sage-800 ring-2 ring-sage-500/25"
                  : "border-warm-taupe bg-sand text-ink-soft ring-2 ring-warm-taupe/40"
                : "border-line bg-parchment text-ink-soft hover:border-sage-300",
            )}
          >
            <span className="block text-2xl" aria-hidden>
              {value ? "🎉" : "😢"}
            </span>
            <span className="mt-1 block">{value ? dict.attending : dict.declined}</span>
          </button>
        ))}
      </div>

      <div>
        <Label htmlFor="rsvp-name">{dict.fullName}</Label>
        <Input id="rsvp-name" name="fullName" minLength={2} maxLength={150} required />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="rsvp-email">{dict.email}</Label>
          <Input id="rsvp-email" name="email" type="email" maxLength={254} required />
        </div>
        <div>
          <Label htmlFor="rsvp-phone">{dict.phone}</Label>
          <Input id="rsvp-phone" name="phone" type="tel" minLength={7} maxLength={30} required />
        </div>
      </div>

      {attending && (
        <>
          <div>
            <Label htmlFor="rsvp-dietary">{dict.dietary}</Label>
            <Input id="rsvp-dietary" name="dietary" placeholder={dict.dietaryPlaceholder} maxLength={1000} />
          </div>

          {/* Companions */}
          <div>
            <Label>{dict.companions}</Label>
            <div className="space-y-2">
              {companions.map((companion, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    aria-label={dict.companionName}
                    placeholder={dict.companionName}
                    value={companion.fullName}
                    minLength={2}
                    maxLength={150}
                    onChange={(e) =>
                      setCompanions((prev) =>
                        prev.map((c, j) => (j === i ? { fullName: e.target.value } : c)),
                      )
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={dict.removeCompanion}
                    onClick={() => setCompanions((prev) => prev.filter((_, j) => j !== i))}
                  >
                    <X />
                  </Button>
                </div>
              ))}
              {companions.length < 20 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCompanions((prev) => [...prev, { fullName: "" }])}
                >
                  <Plus />
                  {dict.addCompanion}
                </Button>
              )}
            </div>
          </div>
        </>
      )}

      <div>
        <Label htmlFor="rsvp-message">{dict.message}</Label>
        <Textarea id="rsvp-message" name="message" placeholder={dict.messagePlaceholder} maxLength={2000} />
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={submitting || attending === null}>
        {submitting && <Loader2 className="animate-spin" />}
        {submitting ? dict.submitting : dict.submit}
      </Button>
    </form>
  );
}
