"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Persist the visitor's language choice in a cookie and refresh the current route. */
export async function setLocale(next: string) {
  if (!isLocale(next)) return;
  const store = await cookies();
  store.set(LOCALE_COOKIE, next, {
    maxAge: ONE_YEAR,
    path: "/",
    sameSite: "lax",
    httpOnly: false,
  });
  revalidatePath("/", "layout");
}
