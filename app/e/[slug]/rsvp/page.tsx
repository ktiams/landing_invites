import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { RsvpForm } from "@/components/public-event/rsvp-form";
import { getPublicEventBySlug } from "@/lib/public-event";
import { getDictionary } from "@/lib/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublicEventBySlug(slug);
  return {
    title: event ? `RSVP · ${event.title}` : "RSVP",
    robots: { index: false, follow: false },
  };
}

export default async function RsvpPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { slug } = await params;
  const { t: token } = await searchParams;

  const event = await getPublicEventBySlug(slug);
  // RSVP only exists for published events with an open window.
  if (
    !event ||
    event.status !== "published" ||
    (event.rsvp_closes_at && new Date(event.rsvp_closes_at) <= new Date())
  ) {
    notFound();
  }

  const dict = getDictionary(event.locale);
  const t9n = dict.publicEvent;

  return (
    <main className="min-h-screen px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-xl">
        <Link
          href={`/e/${event.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" />
          {t9n.rsvp.backToEvent}
        </Link>

        <div className="mt-4 rounded-[2rem] border border-line/80 bg-parchment p-7 shadow-[var(--shadow-card)] sm:p-10">
          <div className="text-center">
            <div className="flex items-center justify-center gap-3 text-gold-500">
              <span className="h-px w-10 bg-current opacity-40" />
              <BrandMark className="size-5" />
              <span className="h-px w-10 bg-current opacity-40" />
            </div>
            <h1 className="mt-4 font-serif text-3xl text-ink">{t9n.rsvp.title}</h1>
            <p className="mt-2 text-sm text-muted">{event.title}</p>
            <p className="mt-1 text-xs text-muted">{t9n.rsvp.subtitle}</p>
          </div>

          <div className="mt-8">
            <RsvpForm dict={t9n.rsvp} eventId={event.id} slug={event.slug} token={token} />
          </div>
        </div>
      </div>
    </main>
  );
}
