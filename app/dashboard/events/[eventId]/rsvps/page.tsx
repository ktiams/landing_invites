import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Inbox } from "lucide-react";
import { createUserClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Confirmaciones" };

const RSVP_BADGE = {
  attending: "sage",
  declined: "blush",
} as const;

export default async function RsvpsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const t = dict.rsvps;

  const supabase = await createUserClient();
  const { data: event } = await supabase
    .from("events")
    .select("id")
    .eq("id", eventId)
    .maybeSingle();
  if (!event) notFound();

  const [{ count: invited }, { data: rsvps }, { count: companions }] = await Promise.all([
    supabase.from("guests").select("*", { head: true, count: "exact" }).eq("event_id", eventId),
    supabase
      .from("rsvps")
      .select("status, dietary_restrictions, message, responded_at, guests(full_name, email, guest_companions(full_name))")
      .eq("event_id", eventId)
      .order("responded_at", { ascending: false }),
    supabase
      .from("guest_companions")
      .select("*, guests!inner(event_id)", { head: true, count: "exact" })
      .eq("guests.event_id", eventId),
  ]);

  const attending = (rsvps ?? []).filter((r) => r.status === "attending").length;
  const declined = (rsvps ?? []).filter((r) => r.status === "declined").length;
  const total = invited ?? 0;
  const pending = Math.max(total - attending - declined, 0);
  const headcount = attending + (companions ?? 0);
  const responseRate = total > 0 ? Math.round(((attending + declined) / total) * 100) : 0;

  const stats = [
    { label: t.stats.invited, value: total },
    { label: t.stats.attending, value: attending, tone: "text-sage-700" },
    { label: t.stats.declined, value: declined },
    { label: t.stats.pending, value: pending },
    { label: t.stats.companions, value: companions ?? 0 },
    { label: t.stats.headcount, value: headcount, tone: "text-gold-700" },
    { label: t.stats.responseRate, value: `${responseRate}%` },
  ];

  const dateLocale = locale === "es" ? "es-MX" : "en-US";

  return (
    <div>
      <h1 className="font-serif text-2xl text-ink">{t.title}</h1>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-line/80 bg-surface px-4 py-4 shadow-[var(--shadow-soft)]"
          >
            <p className={`font-serif text-2xl ${stat.tone ?? "text-ink"}`}>{stat.value}</p>
            <p className="mt-0.5 text-2xs uppercase tracking-wider text-muted">{stat.label}</p>
          </div>
        ))}
      </div>

      {!rsvps?.length ? (
        <div className="mt-10 flex flex-col items-center rounded-[2rem] border border-dashed border-sage-300 bg-sage-50/40 px-6 py-16 text-center">
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-sage-100 text-sage-600">
            <Inbox className="size-7" />
          </span>
          <p className="mt-5 max-w-sm text-muted">{t.empty}</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-line/80 bg-surface shadow-[var(--shadow-soft)]">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-line/70 text-2xs uppercase tracking-widest text-muted">
                <th className="px-5 py-3.5 font-semibold">{t.table.guest}</th>
                <th className="px-5 py-3.5 font-semibold">{t.table.status}</th>
                <th className="px-5 py-3.5 font-semibold">{t.table.companions}</th>
                <th className="px-5 py-3.5 font-semibold">{t.table.dietary}</th>
                <th className="px-5 py-3.5 font-semibold">{t.table.message}</th>
                <th className="px-5 py-3.5 font-semibold">{t.table.respondedAt}</th>
              </tr>
            </thead>
            <tbody>
              {rsvps.map((rsvp, i) => {
                const guest = Array.isArray(rsvp.guests) ? rsvp.guests[0] : rsvp.guests;
                const companionsList = guest?.guest_companions ?? [];
                const status = rsvp.status as keyof typeof RSVP_BADGE;
                return (
                  <tr key={i} className="border-b border-line/50 align-top last:border-0">
                    <td className="px-5 py-3.5">
                      <span className="block font-medium text-ink">{guest?.full_name}</span>
                      {guest?.email && <span className="text-xs text-muted">{guest.email}</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={RSVP_BADGE[status] ?? "outline"}>
                        {dict.guests.rsvpStatus[status] ?? rsvp.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-ink-soft">
                      {companionsList.length ? (
                        <ul className="space-y-0.5">
                          {companionsList.map((c, j) => (
                            <li key={j} className="text-xs">
                              {c.full_name}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="max-w-40 px-5 py-3.5 text-xs text-muted">
                      {rsvp.dietary_restrictions ?? "—"}
                    </td>
                    <td className="max-w-56 px-5 py-3.5 text-xs italic text-muted">
                      {rsvp.message ? `"${rsvp.message}"` : "—"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-muted">
                      {new Intl.DateTimeFormat(dateLocale, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(rsvp.responded_at))}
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
