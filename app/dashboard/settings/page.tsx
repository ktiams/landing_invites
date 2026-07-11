import type { Metadata } from "next";
import { createUserClient } from "@/lib/supabase/server";
import { SettingsForm } from "@/components/team/settings-form";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Configuración" };

export default async function SettingsPage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);

  const supabase = await createUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: ownedHost }] = await Promise.all([
    supabase.from("profiles").select("display_name, locale").eq("id", user!.id).maybeSingle(),
    supabase.from("hosts").select("display_name").eq("owner_user_id", user!.id).maybeSingle(),
  ]);

  return (
    <SettingsForm
      dict={dict.settings}
      initial={{
        displayName: profile?.display_name ?? "",
        locale: (profile?.locale as "es" | "en") ?? locale,
        hostName: ownedHost?.display_name ?? "",
        isOwner: Boolean(ownedHost),
      }}
    />
  );
}
