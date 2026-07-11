"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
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
    return () => {
      document.body.style.overflow = "";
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
        "sticky top-0 z-50 transition-all duration-300",
        scrolled
          ? "border-b border-line/70 bg-surface/85 backdrop-blur-md shadow-[0_1px_20px_-12px_rgba(36,49,38,0.35)]"
          : "border-b border-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label={dict.nav.getStarted} className="shrink-0">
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
          className="inline-flex size-10 items-center justify-center rounded-full text-ink lg:hidden"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-line/70 bg-surface/95 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1 px-5 py-4 sm:px-8">
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-base font-medium text-ink-soft hover:bg-sage-100/60"
              >
                {item.label}
              </a>
            ))}
            <div className="my-2 h-px bg-line" />
            <div className="flex items-center justify-between">
              <LocaleSwitcher current={locale} />
            </div>
            <div className="mt-2 flex flex-col gap-2">
              <Link href="/login" className={buttonVariants({ variant: "cream", size: "md" })} onClick={() => setOpen(false)}>
                {dict.nav.login}
              </Link>
              <Link href="/signup" className={buttonVariants({ variant: "primary", size: "md" })} onClick={() => setOpen(false)}>
                {dict.nav.getStarted}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
