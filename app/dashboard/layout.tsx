import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/brand-mark";
import { LocaleSwitcher } from "@/components/marketing/locale-switcher";
import { signOut } from "@/app/actions/auth";
import { createUserClient } from "@/lib/supabase/server";
import { ensureAccount } from "@/lib/account";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { needsOnboarding } = await ensureAccount(supabase, user);
  if (needsOnboarding) redirect("/onboarding");

  const locale = await getLocale();
  const dict = getDictionary(locale);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-6">
            <Link href="/dashboard">
              <Logo />
            </Link>
            <nav className="hidden items-center gap-1 sm:flex">
              <Link
                href="/dashboard/events"
                className="rounded-pill px-3 py-1.5 text-sm font-medium text-ink-soft transition-colors hover:bg-sage-100/60 hover:text-ink"
              >
                {dict.team.nav.events}
              </Link>
              <Link
                href="/dashboard/team"
                className="rounded-pill px-3 py-1.5 text-sm font-medium text-ink-soft transition-colors hover:bg-sage-100/60 hover:text-ink"
              >
                {dict.team.nav.team}
              </Link>
              <Link
                href="/dashboard/settings"
                className="rounded-pill px-3 py-1.5 text-sm font-medium text-ink-soft transition-colors hover:bg-sage-100/60 hover:text-ink"
              >
                {dict.team.nav.settings}
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <LocaleSwitcher current={locale} />
            <form action={signOut}>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-pill px-3.5 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-sage-100/60"
              >
                <LogOut className="size-4" />
                {dict.auth.signOut}
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">{children}</main>
    </div>
  );
}
