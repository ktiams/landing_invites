"use client";

import { useTransition } from "react";
import { Globe } from "lucide-react";
import { setLocale } from "@/app/actions/locale";
import { locales, localeNames, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export function LocaleSwitcher({ current, className }: { current: Locale; className?: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-pill border border-line bg-surface/70 p-0.5",
        className,
      )}
    >
      <Globe className="ml-2 size-3.5 text-muted" aria-hidden="true" />
      {locales.map((loc: Locale) => {
        const active = loc === current;
        return (
          <button
            key={loc}
            type="button"
            aria-pressed={active}
            disabled={isPending || active}
            onClick={() => startTransition(() => setLocale(loc))}
            className={cn(
              "rounded-pill px-2.5 py-1 text-xs font-medium transition-colors",
              active ? "bg-sage-600 text-cream" : "text-muted hover:text-ink",
            )}
            title={localeNames[loc]}
          >
            {loc.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
