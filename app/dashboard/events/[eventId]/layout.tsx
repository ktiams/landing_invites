import Link from "next/link";
import { notFound } from "next/navigation";
import { createUserClient } from "@/lib/supabase/server";
import { EventTabs } from "@/components/events/event-tabs";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { ArrowLeft } from "lucide-react";

export default async function EventLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const locale = await getLocale();
  const dict = getDictionary(locale);

  const supabase = await createUserClient();
  const { data: event } = await supabase
    .from("events")
    .select("id, title")
    .eq("id", eventId)
    .maybeSingle();
  if (!event) notFound();

  return (
    <div>
      <Link
        href="/dashboard/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-4" />
        {dict.events.listTitle}
      </Link>

      <EventTabs
        eventId={event.id}
        labels={{
          overview: dict.guests.tabOverview,
          guests: dict.guests.tabGuests,
          rsvps: dict.guests.tabRsvps,
          costs: dict.costs.tab,
          checkin: dict.checkin.tab,
        }}
      />

      <div className="mt-6">{children}</div>
    </div>
  );
}
