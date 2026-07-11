import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Sparkles } from "lucide-react";
import { createUserClient } from "@/lib/supabase/server";
import { getEventMetrics } from "@/lib/event-metrics";
import { CostManager, type CostItemRow } from "@/components/events/cost-manager";
import { buttonVariants } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Costos" };

export default async function CostsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const c = dict.costs;

  const supabase = await createUserClient();
  const { data: event } = await supabase
    .from("events")
    .select("id, packages(features)")
    .eq("id", eventId)
    .maybeSingle();
  if (!event) notFound();

  const pkg = Array.isArray(event.packages) ? event.packages[0] : event.packages;
  const hasCostMetrics = Boolean((pkg?.features as { cost_metrics?: boolean } | null)?.cost_metrics);

  if (!hasCostMetrics) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center rounded-[2rem] border border-gold-200 bg-gradient-to-b from-gold-50 to-parchment px-8 py-16 text-center shadow-[var(--shadow-card)]">
        <span className="inline-flex size-14 items-center justify-center rounded-full bg-gold-100 text-gold-600">
          <Sparkles className="size-7" />
        </span>
        <h1 className="mt-5 font-serif text-2xl text-ink">{c.luxeOnly.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">{c.luxeOnly.body}</p>
        {/* Fase 7 wires this to the real upgrade checkout */}
        <Link href="/#packages" className={`${buttonVariants({ variant: "primary", size: "lg" })} mt-7`}>
          {c.luxeOnly.cta}
        </Link>
      </div>
    );
  }

  const [{ data: items }, metrics] = await Promise.all([
    supabase
      .from("event_cost_items")
      .select("id, category, label, amount_cents")
      .eq("event_id", eventId)
      .order("created_at", { ascending: true }),
    getEventMetrics(supabase, eventId),
  ]);

  return (
    <CostManager
      dict={c}
      locale={locale}
      eventId={eventId}
      items={(items ?? []) as CostItemRow[]}
      headcount={metrics.headcount}
      checkins={metrics.checkins}
    />
  );
}
