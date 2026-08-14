import { redirect } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { createUserClient } from "@/lib/supabase/server";
import { ensureAccount } from "@/lib/account";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createUserClient(); const { data: { user } } = await supabase.auth.getUser(); if (!user) redirect("/login");
  const { needsOnboarding } = await ensureAccount(supabase, user); if (needsOnboarding) redirect("/onboarding");
  const locale = await getLocale(); const dict = getDictionary(locale);
  return <DashboardShell locale={locale} email={user.email} signOut={signOut} labels={{ overview: locale === "es" ? "Resumen" : "Overview", events: dict.team.nav.events, team: dict.team.nav.team, settings: dict.team.nav.settings, signOut: dict.auth.signOut }}>{children}</DashboardShell>;
}
