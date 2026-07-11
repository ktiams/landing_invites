import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { Container } from "@/components/ui/container";
import { buttonVariants } from "@/components/ui/button";
import { InvitePreview } from "./invite-preview";
import type { Dictionary } from "@/lib/i18n";

export function Hero({ dict }: { dict: Dictionary }) {
  const h = dict.hero;
  return (
    <section className="relative overflow-hidden pt-10 sm:pt-16">
      {/* Decorative botanical wash */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(60%_60%_at_20%_0%,rgba(191,212,193,0.5),transparent),radial-gradient(50%_50%_at_90%_10%,rgba(220,206,240,0.4),transparent)]"
      />
      <Container className="grid items-center gap-12 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:py-16">
        <div className="animate-[fade-up_0.7s_var(--ease-out-soft)_both] text-center lg:text-left">
          <p className="eyebrow">{h.eyebrow}</p>
          <h1 className="mt-4 font-serif text-[clamp(2.6rem,6vw,4.5rem)] leading-[1.02] text-ink">
            {h.title}
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-ink-soft/90 lg:mx-0">
            {h.subtitle}
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:items-start lg:justify-start">
            <Link href="/signup" className={buttonVariants({ variant: "primary", size: "lg" })}>
              {h.ctaPrimary}
              <ArrowRight />
            </Link>
            <a href="#how-it-works" className={buttonVariants({ variant: "cream", size: "lg" })}>
              <Play className="fill-current" />
              {h.ctaSecondary}
            </a>
          </div>

          <p className="mt-6 text-sm text-muted">{h.trust}</p>
        </div>

        <div className="animate-[fade-up_0.9s_var(--ease-out-soft)_both]">
          <InvitePreview />
        </div>
      </Container>
    </section>
  );
}
