import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/forms";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function SignupPage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return <SignupForm dict={dict.auth} />;
}
