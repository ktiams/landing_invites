import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand-mark";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import { createUserClient } from "@/lib/supabase/server";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Bienvenida" };

export default async function OnboardingPage() {
  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Already onboarded → straight to the dashboard.
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.display_name) redirect("/dashboard");

  const locale = await getLocale();
  const dict = getDictionary(locale);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12">
      <Link href="/" className="mb-8">
        <Logo />
      </Link>
      <div className="w-full max-w-md rounded-[1.75rem] border border-line/80 bg-surface p-8 shadow-[var(--shadow-card)] sm:p-10">
        <OnboardingForm dict={dict.auth} />
      </div>
    </main>
  );
}
