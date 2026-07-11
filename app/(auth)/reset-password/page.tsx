import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/forms";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default async function ResetPasswordPage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return <ResetPasswordForm dict={dict.auth} />;
}
