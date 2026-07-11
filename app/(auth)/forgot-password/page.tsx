import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forms";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default async function ForgotPasswordPage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return <ForgotPasswordForm dict={dict.auth} />;
}
