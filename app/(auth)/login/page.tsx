import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/forms";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function LoginPage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return (
    <Suspense>
      <LoginForm dict={dict.auth} />
    </Suspense>
  );
}
