import type { Metadata } from "next";
import { NewEventWizard, type WizardPackage } from "@/components/events/new-event-wizard";
import { createUserClient } from "@/lib/supabase/server";
import { minSelectableEventDate } from "@/lib/events";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Nuevo evento" };

export default async function NewEventPage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);

  const supabase = await createUserClient();
  const { data } = await supabase
    .from("packages")
    .select("code, price_cents")
    .eq("active", true)
    .order("code", { ascending: false }); // simple first, luxe second

  const packages = ((data ?? []) as WizardPackage[]).sort((a) => (a.code === "simple" ? -1 : 1));

  const minDate = minSelectableEventDate();

  return <NewEventWizard dict={dict} locale={locale} packages={packages} minDate={minDate} />;
}
