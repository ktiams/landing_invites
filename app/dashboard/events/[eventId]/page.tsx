import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarDays,
  ClipboardList,
  ExternalLink,
  MapPin,
  Package as PackageIcon,
  Receipt,
  Users,
} from "lucide-react";
import { createUserClient } from "@/lib/supabase/server";
import { getEventMetrics } from "@/lib/event-metrics";
import { getServerEnv } from "@/lib/env";
import { EventStatusBadge } from "@/components/events/status-badge";
import { CopyButton } from "@/components/copy-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Evento" };

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const d = dict.events.detail;
  const o = dict.eventOverview;

  const supabase = await createUserClient();
  const { data: event } = await supabase
    .from("events")
    .select(
      "id, title, status, starts_at, timezone, slug, location_name, location_address, rsvp_mode, locale, packages(code, name_es, name_en, features)",
    )
    .eq("id", eventId)
    .maybeSingle();
  if (!event) notFound();

  const metrics = await getEventMetrics(supabase, eventId);

  const pkg = Array.isArray(event.packages) ? event.packages[0] : event.packages;
  const packageName = pkg ? (locale === "es" ? pkg.name_es : pkg.name_en) : d.noPackage;
  const hasPhotoDump = Boolean((pkg?.features as { photo_dump?: boolean } | null)?.photo_dump);
  const publicUrl = `${getServerEnv().NEXT_PUBLIC_APP_URL}/e/${event.slug}`;

  const dateFormatted = new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en-US", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: event.timezone,
  }).format(new Date(event.starts_at));

  const guestStats = [
    { label: o.metrics.invited, value: metrics.invited },
    { label: o.metrics.attending, value: metrics.attending, tone: "text-sage-700" },
    { label: o.metrics.declined, value: metrics.declined },
    { label: o.metrics.pending, value: metrics.pending },
    { label: o.metrics.headcount, value: metrics.headcount, tone: "text-gold-700" },
    { label: o.metrics.responseRate, value: `${metrics.responseRate}%` },
  ];

  const dayOfStats = [
    { label: o.metrics.checkins, value: metrics.checkins },
    { label: o.metrics.remindersSent, value: metrics.remindersSent },
    ...(hasPhotoDump
      ? [
          { label: o.metrics.photosPending, value: metrics.photosPending },
          { label: o.metrics.photosApproved, value: metrics.photosApproved },
        ]
      : []),
  ];

  const priceOpts = { locale, fallback: dict.costs.totals.noData };
  const moneyStats = [
    { label: o.metrics.costTotal, value: formatPrice(metrics.costTotalCents, priceOpts) },
    { label: o.metrics.costPerConfirmed, value: formatPrice(metrics.costPerConfirmedCents, priceOpts) },
    { label: o.metrics.costPerAttendee, value: formatPrice(metrics.costPerAttendeeCents, priceOpts) },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-3xl text-ink">{event.title}</h1>
        <EventStatusBadge status={event.status} dict={dict} />
      </div>

      {event.status === "draft" && (
        <p className="mt-4 rounded-xl border border-gold-200 bg-gold-50 px-4 py-3 text-sm text-gold-800">
          {d.draftNotice}
        </p>
      )}

      {/* Guest metrics */}
      <h2 className="mt-8 text-xs font-semibold uppercase tracking-widest text-muted">{o.guestsSection}</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {guestStats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">{o.dayOfSection}</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {dayOfStats.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">{o.moneySection}</h2>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {moneyStats.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </div>
        </div>
      </div>

      {/* Event facts */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="size-4 text-sage-600" />
              {d.when}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm capitalize text-ink-soft">{dateFormatted}</p>
            <p className="mt-1 text-xs text-muted">{event.timezone.replace(/_/g, " ")}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="size-4 text-sage-600" />
              {d.where}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-ink-soft">{event.location_name ?? "—"}</p>
            {event.location_address && <p className="mt-1 text-xs text-muted">{event.location_address}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <PackageIcon className="size-4 text-sage-600" />
              {d.packageLabel}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-ink-soft">{packageName}</p>
            <p className="mt-1 text-xs text-muted">
              RSVP: {dict.events.wizard.steps.how.rsvpModes[event.rsvp_mode as "open"].name}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Public link + quick actions */}
      <div className="mt-8 rounded-2xl border border-line/80 bg-sand/40 p-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted">{d.publicPage}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          <code className="max-w-full truncate rounded-lg bg-surface px-3 py-1.5 text-sm text-ink-soft">
            {publicUrl.replace(/^https?:\/\//, "")}
          </code>
          <CopyButton value={publicUrl} label={o.copyLink} copiedLabel={o.copied} />
          <a
            href={`/e/${event.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gold-600 hover:underline"
          >
            <ExternalLink className="size-4" />
            {o.quick.viewPublic}
          </a>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2.5">
        <Link
          href={`/dashboard/events/${event.id}/guests`}
          className={buttonVariants({ variant: "secondary", size: "md" })}
        >
          <Users />
          {o.quick.guests}
        </Link>
        <Link
          href={`/dashboard/events/${event.id}/rsvps`}
          className={buttonVariants({ variant: "cream", size: "md" })}
        >
          <ClipboardList />
          {o.quick.rsvps}
        </Link>
        <Link
          href={`/dashboard/events/${event.id}/costs`}
          className={buttonVariants({ variant: "cream", size: "md" })}
        >
          <Receipt />
          {o.quick.costs}
        </Link>
      </div>
    </div>
  );
}

function StatCard({ label, value, tone }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className="rounded-2xl border border-line/80 bg-surface px-4 py-4 shadow-[var(--shadow-soft)]">
      <p className={`truncate font-serif text-2xl ${tone ?? "text-ink"}`}>{value}</p>
      <p className="mt-0.5 text-2xs uppercase tracking-wider text-muted">{label}</p>
    </div>
  );
}
