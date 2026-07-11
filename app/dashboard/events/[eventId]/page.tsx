import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, ExternalLink, MapPin, Package as PackageIcon } from "lucide-react";
import { createUserClient } from "@/lib/supabase/server";
import { EventStatusBadge } from "@/components/events/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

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

  const supabase = await createUserClient();
  // RLS restricts this to events of hosts the user belongs to.
  const { data: event } = await supabase
    .from("events")
    .select("id, title, status, starts_at, timezone, slug, location_name, location_address, rsvp_mode, locale, packages(code, name_es, name_en)")
    .eq("id", eventId)
    .maybeSingle();

  if (!event) notFound();

  const pkg = Array.isArray(event.packages) ? event.packages[0] : event.packages;
  const packageName = pkg ? (locale === "es" ? pkg.name_es : pkg.name_en) : d.noPackage;
  const publicUrl = `/e/${event.slug}`;

  const dateFormatted = new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en-US", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: event.timezone,
  }).format(new Date(event.starts_at));

  return (
    <div>
      <Link
        href="/dashboard/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-4" />
        {dict.events.listTitle}
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-3xl text-ink">{event.title}</h1>
        <EventStatusBadge status={event.status} dict={dict} />
      </div>

      {event.status === "draft" && (
        <p className="mt-4 rounded-xl border border-gold-200 bg-gold-50 px-4 py-3 text-sm text-gold-800">
          {d.draftNotice}
        </p>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="size-4 text-sage-600" />
              {d.when}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-ink-soft">{dateFormatted}</p>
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

      <div className="mt-8 rounded-2xl border border-line/80 bg-sand/40 p-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted">{d.publicPage}</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <code className="rounded-lg bg-surface px-3 py-1.5 text-sm text-ink-soft">{publicUrl}</code>
          <span className="inline-flex items-center gap-1 text-xs text-muted">
            <ExternalLink className="size-3.5" />
            {dict.events.status[event.status as "draft"]}
          </span>
        </div>
      </div>
    </div>
  );
}
