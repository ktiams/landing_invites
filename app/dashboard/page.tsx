import type { Metadata } from "next";
import Link from "next/link";
import { CalendarHeart, Plus } from "lucide-react";
import { createUserClient } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Panel" };

export default async function DashboardPage() {
  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const locale = await getLocale();
  const dict = getDictionary(locale);

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user!.id)
    .maybeSingle();

  const { data: events } = await supabase
    .from("events")
    .select("id, title, status, starts_at, slug")
    .order("starts_at", { ascending: true });

  const firstName = profile?.display_name?.split(" ")[0] ?? "";

  return (
    <div>
      <h1 className="font-serif text-3xl text-ink">
        {dict.dashboard.welcome}
        {firstName ? `, ${firstName}` : ""} 👋
      </h1>

      {!events?.length ? (
        <div className="mt-16 flex flex-col items-center rounded-[2rem] border border-dashed border-sage-300 bg-sage-50/40 px-6 py-20 text-center">
          <span className="inline-flex size-16 items-center justify-center rounded-full bg-sage-100 text-sage-600">
            <CalendarHeart className="size-8" />
          </span>
          <h2 className="mt-6 font-serif text-2xl text-ink">{dict.dashboard.emptyTitle}</h2>
          <p className="mt-2 max-w-sm text-muted">{dict.dashboard.emptySubtitle}</p>
          <Link href="/dashboard/events/new" className={`${buttonVariants({ size: "lg" })} mt-8`}>
            <Plus />
            {dict.dashboard.createEvent}
          </Link>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <li key={event.id}>
              <Link
                href={`/dashboard/events/${event.id}`}
                className="block rounded-2xl border border-line/80 bg-surface p-6 shadow-[var(--shadow-soft)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-card)]"
              >
                <p className="font-serif text-lg text-ink">{event.title}</p>
                <p className="mt-1 text-sm text-muted">{new Date(event.starts_at).toLocaleString(locale === "es" ? "es-MX" : "en-US")}</p>
                <p className="mt-2 text-xs uppercase tracking-wider text-muted">{event.status}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
