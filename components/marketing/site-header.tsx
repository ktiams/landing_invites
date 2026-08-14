"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand-mark";
import { buttonVariants } from "@/components/ui/button";
import { LocaleSwitcher } from "./locale-switcher";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export function SiteHeader({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const nav = [
    { href: "#packages", label: dict.nav.packages },
    { href: "#how-it-works", label: dict.nav.howItWorks },
    { href: "#use-cases", label: dict.nav.useCases },
    { href: "#faq", label: dict.nav.faq },
  ];

  return (
    <header
      className={cn(
        "sticky top-0 z-50 bg-sage-mist/75 backdrop-blur-lg transition-all duration-300",
        scrolled
          ? "border-b border-sage-300/70 bg-sage-100/75 backdrop-blur-xl shadow-[0_8px_28px_-22px_rgba(51,68,56,0.32)]"
          : "border-b border-sage-200/60",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label={dict.nav.getStarted} className="shrink-0 rounded-xl border border-line/60 bg-parchment/65 px-3 py-2 shadow-[var(--shadow-soft)]">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-pill px-3.5 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-sage-100/60 hover:text-ink"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <LocaleSwitcher current={locale} />
          <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            {dict.nav.login}
          </Link>
          <Link href="/signup" className={buttonVariants({ variant: "primary", size: "sm" })}>
            {dict.nav.getStarted}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
          aria-expanded={open}
          aria-controls="mobile-navigation"
          className="relative z-50 inline-flex size-10 items-center justify-center lg:hidden"
        >
          <span aria-hidden className="relative flex size-6 items-center justify-center">
            <span
              className={cn(
                "absolute h-0.5 w-6 rounded-full bg-ink transition-all duration-300 ease-[cubic-bezier(0.76,0,0.24,1)]",
                open ? "translate-y-0 rotate-45" : "-translate-y-2",
              )}
            />
            <span
              className={cn(
                "absolute h-0.5 w-6 rounded-full bg-ink transition-all duration-300 ease-[cubic-bezier(0.76,0,0.24,1)]",
                open ? "scale-x-0 opacity-0" : "scale-x-100 opacity-100",
              )}
            />
            <span
              className={cn(
                "absolute h-0.5 w-6 rounded-full bg-ink transition-all duration-300 ease-[cubic-bezier(0.76,0,0.24,1)]",
                open ? "translate-y-0 -rotate-45" : "translate-y-2",
              )}
            />
          </span>
        </button>
      </div>

      <div
        className={cn("fixed inset-0 z-40 lg:hidden", open ? "pointer-events-auto" : "pointer-events-none")}
        aria-hidden={!open}
      >
        <button
          type="button"
          tabIndex={open ? 0 : -1}
          aria-label={locale === "es" ? "Cerrar menú" : "Close menu"}
          onClick={() => setOpen(false)}
          className={cn(
            "absolute inset-0 size-full cursor-default bg-ink/25 backdrop-blur-sm transition-opacity duration-500",
            open ? "opacity-100" : "opacity-0",
          )}
        />
        <div
          id="mobile-navigation"
          className={cn(
            "absolute right-0 top-0 flex h-full w-[85%] max-w-sm flex-col justify-center gap-1 bg-surface px-8 shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)]",
            open ? "translate-x-0" : "translate-x-full",
          )}
        >
          {nav.map((item, i) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="py-1.5 font-serif text-4xl font-semibold text-ink transition-all duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] hover:text-gold-600"
              style={{
                opacity: open ? 1 : 0,
                transform: open ? "translateX(0)" : "translateX(2rem)",
                transitionDelay: `${open ? 100 + i * 60 : 0}ms`,
              }}
            >
              {item.label}
            </a>
          ))}
          <div
            className="mt-8 border-t border-line pt-8"
            style={{
              opacity: open ? 1 : 0,
              transform: open ? "translateX(0)" : "translateX(2rem)",
              transition:
                "opacity 500ms cubic-bezier(0.76,0,0.24,1), transform 500ms cubic-bezier(0.76,0,0.24,1)",
              transitionDelay: open ? "450ms" : "0ms",
            }}
          >
            <div className="mb-4">
              <LocaleSwitcher current={locale} />
            </div>
            <div className="flex flex-col gap-2">
              <Link href="/login" className={buttonVariants({ variant: "cream", size: "md" })} onClick={() => setOpen(false)}>
                {dict.nav.login}
              </Link>
              <Link href="/signup" className={buttonVariants({ variant: "primary", size: "md" })} onClick={() => setOpen(false)}>
                {dict.nav.getStarted}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
