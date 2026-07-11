import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge conditional class names, resolving Tailwind conflicts. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format a price in cents to a localized currency string, or a fallback when unset. */
export function formatPrice(
  cents: number | null | undefined,
  { locale = "es", currency = "USD", fallback = "" }: { locale?: string; currency?: string; fallback?: string } = {},
) {
  if (cents == null) return fallback;
  return new Intl.NumberFormat(locale === "es" ? "es-MX" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}
