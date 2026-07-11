import Link from "next/link";
import { MailOpen, Users, PartyPopper, Camera, ArrowRight } from "lucide-react";
import { Container, Section } from "@/components/ui/container";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n";

const featureIcons = [MailOpen, Users, PartyPopper, Camera];
const featureTints = ["bg-sage-100 text-sage-700", "bg-blush text-[#8a5a5e]", "bg-lavender text-[#5b4b7a]", "bg-gold-100 text-gold-700"];

export function Features({ dict }: { dict: Dictionary }) {
  return (
    <Section id="features">
      <Container>
        <SectionHeading eyebrow={dict.features.eyebrow} title={dict.features.title} />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {dict.features.items.map((item, i) => {
            const Icon = featureIcons[i];
            return (
              <Card key={item.title} className="p-6 transition-transform duration-300 hover:-translate-y-1">
                <span className={`inline-flex size-12 items-center justify-center rounded-2xl ${featureTints[i]}`}>
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-5 font-serif text-xl text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
              </Card>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}

export function UseCases({ dict }: { dict: Dictionary }) {
  const u = dict.useCases;
  return (
    <Section id="use-cases" className="bg-gradient-to-b from-transparent via-sage-50/40 to-transparent">
      <Container>
        <SectionHeading eyebrow={u.eyebrow} title={u.title} subtitle={u.subtitle} />
        <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {u.items.map((item) => (
            <div
              key={item.name}
              className="flex flex-col items-center gap-3 rounded-2xl border border-line/70 bg-surface/70 px-4 py-7 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-card)]"
            >
              <span className="text-3xl" aria-hidden>
                {item.emoji}
              </span>
              <span className="text-sm font-medium text-ink-soft">{item.name}</span>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function HowItWorks({ dict }: { dict: Dictionary }) {
  const h = dict.howItWorks;
  return (
    <Section id="how-it-works">
      <Container>
        <SectionHeading eyebrow={h.eyebrow} title={h.title} />
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {h.steps.map((step, i) => (
            <li key={step.title} className="relative">
              <Card className="h-full p-7">
                <span className="inline-flex size-11 items-center justify-center rounded-full bg-gradient-to-b from-sage-400 to-sage-600 font-serif text-lg text-cream shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]">
                  {i + 1}
                </span>
                <h3 className="mt-5 font-serif text-xl text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.description}</p>
              </Card>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

export function FinalCta({ dict }: { dict: Dictionary }) {
  const c = dict.finalCta;
  return (
    <Section>
      <Container>
        <div className="relative overflow-hidden rounded-[2rem] border border-sage-200 bg-gradient-to-br from-sage-100 via-parchment to-blush/40 px-6 py-16 text-center shadow-[var(--shadow-card)] sm:px-16">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-gold-200/30 blur-3xl"
          />
          <h2 className="font-serif text-[clamp(2rem,4vw,3rem)] leading-tight text-ink">{c.title}</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-ink-soft">{c.subtitle}</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/signup" className={buttonVariants({ variant: "primary", size: "lg" })}>
              {c.cta}
              <ArrowRight />
            </Link>
            <Link href="/contact" className={buttonVariants({ variant: "outline", size: "lg" })}>
              {c.secondary}
            </Link>
          </div>
        </div>
      </Container>
    </Section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 font-serif text-[clamp(1.9rem,3.5vw,2.75rem)] leading-tight text-ink">{title}</h2>
      {subtitle && <p className="mt-4 text-lg leading-relaxed text-muted">{subtitle}</p>}
    </div>
  );
}
