"use client";

import { useActionState, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, Sparkles } from "lucide-react";
import { createEvent, type CreateEventState } from "@/app/actions/events";
import { Button } from "@/components/ui/button";
import { Input, Label, fieldBase } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { COMMON_TIMEZONES, EVENT_TYPES, RSVP_MODES, type EventType, type RsvpMode } from "@/lib/events";
import { formatPrice, cn } from "@/lib/utils";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";

const TYPE_EMOJI: Record<EventType, string> = {
  birthday: "🎈",
  wedding: "💍",
  baby_shower: "🍼",
  graduation: "🎓",
  corporate: "💼",
  other: "✨",
};

export interface WizardPackage {
  code: "simple" | "luxe";
  price_cents: number | null;
}

const STEPS = ["type", "name", "when", "where", "how", "pkg"] as const;
type Step = (typeof STEPS)[number];

export function NewEventWizard({
  dict,
  locale,
  packages,
  minDate,
}: {
  dict: Dictionary;
  locale: Locale;
  packages: WizardPackage[];
  /** Earliest selectable date (yyyy-mm-dd), computed server-side. */
  minDate: string;
}) {
  const w = dict.events.wizard;
  const [state, formAction, pending] = useActionState<CreateEventState, FormData>(createEvent, {
    error: null,
  });

  const detectedTz = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      return "America/Mexico_City";
    }
  }, []);
  const timezones = useMemo(() => {
    const list: string[] = [...COMMON_TIMEZONES];
    if (!list.includes(detectedTz)) list.unshift(detectedTz);
    return list;
  }, [detectedTz]);

  const [stepIndex, setStepIndex] = useState(0);
  const [eventType, setEventType] = useState<EventType | null>(null);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("17:00");
  const [timezone, setTimezone] = useState(detectedTz);
  const [venueName, setVenueName] = useState("");
  const [venueAddress, setVenueAddress] = useState("");
  const [inviteLocale, setInviteLocale] = useState<Locale>(locale);
  const [rsvpMode, setRsvpMode] = useState<RsvpMode>("open");
  const [packageCode, setPackageCode] = useState<"simple" | "luxe">("simple");

  const step: Step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;

  const canContinue: boolean =
    (step === "type" && eventType !== null) ||
    (step === "name" && title.trim().length >= 2) ||
    (step === "when" && Boolean(date && time && timezone)) ||
    step === "where" ||
    step === "how" ||
    step === "pkg";

  const errorMessage =
    state.error === "invalid_date" ? w.errors.invalidDate : state.error ? w.errors.generic : null;

  return (
    <form
      action={formAction}
      onKeyDown={(e) => {
        // Prevent implicit submit while navigating intermediate steps.
        if (e.key === "Enter" && !isLast && (e.target as HTMLElement).tagName !== "TEXTAREA") {
          e.preventDefault();
          if (canContinue) setStepIndex((i) => Math.min(i + 1, STEPS.length - 1));
        }
      }}
      className="mx-auto w-full max-w-2xl"
    >
      {/* Collected state travels as hidden fields */}
      <input type="hidden" name="eventType" value={eventType ?? ""} />
      <input type="hidden" name="title" value={title} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="time" value={time} />
      <input type="hidden" name="timezone" value={timezone} />
      <input type="hidden" name="venueName" value={venueName} />
      <input type="hidden" name="venueAddress" value={venueAddress} />
      <input type="hidden" name="locale" value={inviteLocale} />
      <input type="hidden" name="rsvpMode" value={rsvpMode} />
      <input type="hidden" name="packageCode" value={packageCode} />

      {/* Progress */}
      <div className="mb-8 flex items-center gap-1.5" aria-hidden>
        {STEPS.map((s, i) => (
          <span
            key={s}
            className={cn(
              "h-1.5 flex-1 rounded-pill transition-colors duration-300",
              i <= stepIndex ? "bg-sage-500" : "bg-line",
            )}
          />
        ))}
      </div>

      <div className="rounded-[2rem] border border-line/80 bg-surface p-7 shadow-[var(--shadow-card)] sm:p-10">
        {step === "type" && (
          <StepShell title={w.steps.type.title} subtitle={w.steps.type.subtitle}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {EVENT_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setEventType(t)}
                  aria-pressed={eventType === t}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-2xl border px-4 py-6 transition-all",
                    eventType === t
                      ? "border-sage-500 bg-sage-50 shadow-[var(--shadow-soft)] ring-2 ring-sage-500/25"
                      : "border-line bg-parchment hover:border-sage-300 hover:bg-sage-50/50",
                  )}
                >
                  <span className="text-3xl">{TYPE_EMOJI[t]}</span>
                  <span className="text-sm font-medium text-ink-soft">{w.types[t]}</span>
                </button>
              ))}
            </div>
          </StepShell>
        )}

        {step === "name" && (
          <StepShell title={w.steps.name.title} subtitle={w.steps.name.subtitle}>
            <Label htmlFor="wizard-title">{w.steps.name.label}</Label>
            <Input
              id="wizard-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={w.steps.name.placeholder}
              maxLength={120}
              autoFocus
            />
          </StepShell>
        )}

        {step === "when" && (
          <StepShell title={w.steps.when.title} subtitle={w.steps.when.subtitle}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="wizard-date">{w.steps.when.dateLabel}</Label>
                <Input
                  id="wizard-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  min={minDate}
                />
              </div>
              <div>
                <Label htmlFor="wizard-time">{w.steps.when.timeLabel}</Label>
                <Input id="wizard-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
              </div>
            </div>
            <div className="mt-4">
              <Label htmlFor="wizard-tz">{w.steps.when.timezoneLabel}</Label>
              <select
                id="wizard-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className={cn(fieldBase, "h-11 appearance-none")}
              >
                {timezones.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>
          </StepShell>
        )}

        {step === "where" && (
          <StepShell title={w.steps.where.title} subtitle={w.steps.where.subtitle}>
            <div className="space-y-4">
              <div>
                <Label htmlFor="wizard-venue">{w.steps.where.venueLabel}</Label>
                <Input
                  id="wizard-venue"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  placeholder={w.steps.where.venuePlaceholder}
                  maxLength={160}
                />
              </div>
              <div>
                <Label htmlFor="wizard-address">{w.steps.where.addressLabel}</Label>
                <Input
                  id="wizard-address"
                  value={venueAddress}
                  onChange={(e) => setVenueAddress(e.target.value)}
                  placeholder={w.steps.where.addressPlaceholder}
                  maxLength={300}
                />
              </div>
            </div>
          </StepShell>
        )}

        {step === "how" && (
          <StepShell title={w.steps.how.title} subtitle={w.steps.how.subtitle}>
            <Label>{w.steps.how.localeLabel}</Label>
            <div className="mb-5 grid grid-cols-2 gap-2">
              {(["es", "en"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setInviteLocale(l)}
                  aria-pressed={inviteLocale === l}
                  className={cn(
                    "rounded-xl border px-4 py-3 text-sm font-medium transition-all",
                    inviteLocale === l
                      ? "border-sage-500 bg-sage-50 ring-2 ring-sage-500/25"
                      : "border-line bg-parchment hover:border-sage-300",
                  )}
                >
                  {l === "es" ? "Español" : "English"}
                </button>
              ))}
            </div>

            <Label>{w.steps.how.rsvpLabel}</Label>
            <div className="space-y-2">
              {RSVP_MODES.map((mode) => {
                const m = w.steps.how.rsvpModes[mode];
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setRsvpMode(mode)}
                    aria-pressed={rsvpMode === mode}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl border px-4 py-3.5 text-left transition-all",
                      rsvpMode === mode
                        ? "border-sage-500 bg-sage-50 ring-2 ring-sage-500/25"
                        : "border-line bg-parchment hover:border-sage-300",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border",
                        rsvpMode === mode ? "border-sage-600 bg-sage-600 text-cream" : "border-line bg-surface",
                      )}
                    >
                      {rsvpMode === mode && <Check className="size-3" strokeWidth={3} />}
                    </span>
                    <span>
                      <span className="block text-sm font-medium text-ink">{m.name}</span>
                      <span className="block text-xs text-muted">{m.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </StepShell>
        )}

        {step === "pkg" && (
          <StepShell title={w.steps.pkg.title} subtitle={w.steps.pkg.subtitle}>
            <div className="grid gap-3 sm:grid-cols-2">
              {packages.map((pkg) => {
                const plan = dict.packages.plans[pkg.code];
                const selected = packageCode === pkg.code;
                const price = formatPrice(pkg.price_cents, { locale });
                return (
                  <button
                    key={pkg.code}
                    type="button"
                    onClick={() => setPackageCode(pkg.code)}
                    aria-pressed={selected}
                    className={cn(
                      "relative flex flex-col items-start rounded-2xl border p-5 text-left transition-all",
                      selected
                        ? "border-gold-400 bg-gold-50 ring-2 ring-gold-400/30"
                        : "border-line bg-parchment hover:border-gold-300",
                    )}
                  >
                    {pkg.code === "luxe" && (
                      <Badge variant="gold" className="absolute -top-2.5 right-4">
                        <Sparkles className="size-3" />
                        {dict.packages.mostPopular}
                      </Badge>
                    )}
                    <span className="font-serif text-xl text-ink">{plan.name}</span>
                    <span className="mt-1 text-xs text-muted">{plan.tagline}</span>
                    <span className="mt-3 font-serif text-2xl text-ink">
                      {price || dict.packages.priceComingSoon}
                    </span>
                  </button>
                );
              })}
            </div>
          </StepShell>
        )}

        {errorMessage && (
          <p role="alert" className="mt-5 rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
            {errorMessage}
          </p>
        )}

        {/* Navigation */}
        <div className="mt-8 flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStepIndex((i) => Math.max(i - 1, 0))}
            className={cn(stepIndex === 0 && "invisible")}
          >
            <ArrowLeft />
            {w.back}
          </Button>

          {isLast ? (
            <Button type="submit" size="lg" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : <Check />}
              {pending ? w.creating : w.create}
            </Button>
          ) : (
            <Button
              type="button"
              size="lg"
              disabled={!canContinue}
              onClick={() => setStepIndex((i) => Math.min(i + 1, STEPS.length - 1))}
            >
              {w.next}
              <ArrowRight />
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}

function StepShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="animate-[fade-up_0.4s_var(--ease-out-soft)_both]">
      <h1 className="font-serif text-2xl text-ink sm:text-3xl">{title}</h1>
      <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
      <div className="mt-6">{children}</div>
    </div>
  );
}
