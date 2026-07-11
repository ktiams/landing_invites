import es from "./dictionaries/es";
import en from "./dictionaries/en";
import type { Locale } from "./config";

export type Dictionary = typeof es;

const dictionaries: Record<Locale, Dictionary> = { es, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? es;
}

export * from "./config";
