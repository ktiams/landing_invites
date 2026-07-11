import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, CalendarPlus, MapPin, Shirt, Info, ListOrdered } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { buttonVariants } from "@/components/ui/button";
import { getPublicEventBySlug, type PublicEvent } from "@/lib/public-event";
import { getDictionary } from "@/lib/i18n";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublicEventBySlug(slug);
  if (!event) return { title: "Evento" };
  const dict = getDictionary(event.locale);
  return {
    title: event.title,
    description: `${dict.publicEvent.invitedTo} ${event.title}`,
    // Private celebrations stay out of search indexes.
    robots: { index: false, follow: false },
    openGraph: {
      title: event.title,
      description: `${dict.publicEvent.invitedTo} ${event.title} · ${brand.name}`,
      type: "website",
    },
  };
}

const TYPE_EMOJI: Record<string, string> = {
  birthday: "🎈",
  wedding: "💍",
  baby_shower: "🍼",
  graduation: "🎓",
  corporate: "💼",
  other: "✨",
};

function googleCalendarUrl(event: PublicEvent): string {
  const start = new Date(event.starts_at);
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${fmt(start)}/${fmt(end)}`,
    ctz: event.timezone,
    ...(event.location_name
      ? { location: [event.location_name, event.location_address].filter(Boolean).join(", ") }
      : {}),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export default async function PublicEventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getPublicEventBySlug(slug);
  if (!event) notFound();

  const dict = getDictionary(event.locale);
  const t = dict.publicEvent;
  const emoji = TYPE_EMOJI[event.content.event_type ?? "other"] ?? "✨";

  const dateLocale = event.locale === "es" ? "es-MX" : "en-US";
  const dateLong = new Intl.DateTimeFormat(dateLocale, {
    dateStyle: "full",
    timeZone: event.timezone,
  }).format(new Date(event.starts_at));
  const timeShort = new Intl.DateTimeFormat(dateLocale, {
    timeStyle: "short",
    timeZone: event.timezone,
  }).format(new Date(event.starts_at));

  const rsvpOpen =
    event.status === "published" &&
    (!event.rsvp_closes_at || new Date(event.rsvp_closes_at) > new Date());

  const mapsUrl = event.location_address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        [event.location_name, event.location_address].filter(Boolean).join(", "),
      )}`
    : null;

  return (
    <main className="min-h-screen px-4 py-10 sm:py-16">
      {event.isPreview && (
        <div className="mx-auto mb-6 max-w-2xl rounded-xl border border-gold-300 bg-gold-50 px-4 py-3 text-center text-sm font-medium text-gold-800">
          {t.previewBanner}
        </div>
      )}

      <article className="relative mx-auto max-w-2xl overflow-hidden rounded-[2.5rem] border border-line/80 bg-parchment shadow-[var(--shadow-lifted)]">
        {/* Bunting */}
        <div aria-hidden className="flex justify-center gap-2 pt-10">
          {["bg-blush", "bg-sage-300", "bg-gold-200", "bg-lavender", "bg-sage-200", "bg-blush", "bg-gold-200"].map(
            (c, i) => (
              <span
                key={i}
                className={cn("h-4 w-4 rounded-b-full", c)}
                style={{ transform: `translateY(${i % 2 ? 3 : 0}px)` }}
              />
            ),
          )}
        </div>

        <div className="px-6 pb-12 pt-8 text-center sm:px-14">
          {event.status === "cancelled" ? (
            <StatusPanel emoji="🕊️" title={t.cancelled.title} body={t.cancelled.body} />
          ) : event.status === "completed" ? (
            <StatusPanel emoji="🌟" title={t.completed.title} body={t.completed.body} />
          ) : (
            <>
              <p className="eyebrow">{t.invitedTo}</p>
              <div className="mt-5 text-5xl" aria-hidden>
                {emoji}
              </div>
              <h1 className="mx-auto mt-4 max-w-lg font-serif text-[clamp(2.2rem,6vw,3.4rem)] leading-[1.08] text-ink">
                {event.title}
              </h1>

              <div className="my-7 flex items-center justify-center gap-3 text-gold-500">
                <span className="h-px w-12 bg-current opacity-40" />
                <BrandMark className="size-6" />
                <span className="h-px w-12 bg-current opacity-40" />
              </div>

              {/* When / where */}
              <div className="mx-auto grid max-w-md gap-4 text-left">
                <div className="flex items-start gap-3.5 rounded-2xl border border-line/70 bg-surface/70 px-5 py-4">
                  <CalendarDays className="mt-0.5 size-5 shrink-0 text-sage-600" />
                  <div>
                    <p className="text-2xs font-semibold uppercase tracking-widest text-muted">{t.when}</p>
                    <p className="mt-0.5 font-medium capitalize text-ink">{dateLong}</p>
                    <p className="text-sm text-ink-soft">{timeShort}</p>
                  </div>
                </div>

                {event.location_name && (
                  <div className="flex items-start gap-3.5 rounded-2xl border border-line/70 bg-surface/70 px-5 py-4">
                    <MapPin className="mt-0.5 size-5 shrink-0 text-sage-600" />
                    <div>
                      <p className="text-2xs font-semibold uppercase tracking-widest text-muted">{t.where}</p>
                      <p className="mt-0.5 font-medium text-ink">{event.location_name}</p>
                      {event.location_address && (
                        <p className="text-sm text-ink-soft">{event.location_address}</p>
                      )}
                      {mapsUrl && (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-block text-sm font-medium text-gold-600 hover:underline"
                        >
                          {t.viewMap} →
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {event.content.dress_code && (
                  <DetailRow icon={<Shirt className="size-5 text-sage-600" />} label={t.dressCode}>
                    {event.content.dress_code}
                  </DetailRow>
                )}

                {!!event.content.agenda?.length && (
                  <div className="flex items-start gap-3.5 rounded-2xl border border-line/70 bg-surface/70 px-5 py-4">
                    <ListOrdered className="mt-0.5 size-5 shrink-0 text-sage-600" />
                    <div className="flex-1">
                      <p className="text-2xs font-semibold uppercase tracking-widest text-muted">{t.agenda}</p>
                      <ul className="mt-1.5 space-y-1.5">
                        {event.content.agenda.map((item, i) => (
                          <li key={i} className="flex gap-3 text-sm">
                            {item.time && <span className="font-medium text-gold-600">{item.time}</span>}
                            <span className="text-ink-soft">{item.label}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {event.content.notes && (
                  <DetailRow icon={<Info className="size-5 text-sage-600" />} label={t.notes}>
                    {event.content.notes}
                  </DetailRow>
                )}
              </div>

              {/* CTA */}
              <div className="mt-9 flex flex-col items-center gap-3">
                {rsvpOpen ? (
                  <Link
                    href={`/e/${event.slug}/rsvp`}
                    className={buttonVariants({ variant: "primary", size: "xl" })}
                  >
                    {t.rsvpCta}
                  </Link>
                ) : (
                  event.status === "published" && (
                    <p className="text-sm font-medium text-muted">{t.rsvpClosed}</p>
                  )
                )}
                <a
                  href={googleCalendarUrl(event)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft transition-colors hover:text-gold-600"
                >
                  <CalendarPlus className="size-4" />
                  {t.addToCalendar}
                </a>
              </div>
            </>
          )}
        </div>

        {/* Brand footer */}
        <footer className="border-t border-line/60 bg-surface/60 py-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-ink"
          >
            <BrandMark className="size-4" />
            {brand.name}
          </Link>
        </footer>
      </article>
    </main>
  );
}

function DetailRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3.5 rounded-2xl border border-line/70 bg-surface/70 px-5 py-4">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div>
        <p className="text-2xs font-semibold uppercase tracking-widest text-muted">{label}</p>
        <p className="mt-0.5 text-sm text-ink-soft">{children}</p>
      </div>
    </div>
  );
}

function StatusPanel({ emoji, title, body }: { emoji: string; title: string; body: string }) {
  return (
    <div className="py-10">
      <div className="text-5xl" aria-hidden>
        {emoji}
      </div>
      <h1 className="mt-5 font-serif text-3xl text-ink">{title}</h1>
      <p className="mx-auto mt-3 max-w-sm text-muted">{body}</p>
    </div>
  );
}
