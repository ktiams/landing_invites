import Link from "next/link";
import Image from "next/image";
import { MailOpen, Users, PartyPopper, Camera, ArrowRight, CalendarDays, CheckCircle2 } from "lucide-react";
import { Container, Section } from "@/components/ui/container";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Reveal } from "./reveal";
import type { Dictionary } from "@/lib/i18n";

const featureIcons = [MailOpen, Users, PartyPopper, Camera];
const featureTints = ["bg-sage-100 text-sage-700", "bg-blush text-[#8a5a5e]", "bg-lavender text-[#5b4b7a]", "bg-gold-100 text-gold-700"];

export function Features({ dict }: { dict: Dictionary }) {
  return (
    <Section id="features" className="relative overflow-hidden bg-parchment/55">
      <Container>
        <div className="grid items-end gap-6 lg:grid-cols-[.8fr_1.2fr]">
          <div><p className="eyebrow">{dict.features.eyebrow}</p><h2 className="mt-3 max-w-lg font-serif text-[clamp(2.2rem,4vw,3.4rem)] leading-[1.05] text-ink">{dict.features.title}</h2></div>
          <div className="feature-dashboard-preview">
            <aside><span className="inline-flex size-8 items-center justify-center rounded-lg bg-sage-200"><CalendarDays className="size-4" /></span><i /><i /><i /></aside>
            <div><p className="text-2xs font-semibold uppercase tracking-widest text-muted">Celebration overview</p><div className="mt-3 grid grid-cols-3 gap-2"><b>128<small>Invitados</small></b><b>92%<small>RSVP</small></b><b>84<small>Confirmados</small></b></div><div className="mt-3 h-10 rounded-lg bg-[linear-gradient(135deg,transparent_10%,rgba(95,127,102,.25)_11%_12%,transparent_13%_24%,rgba(95,127,102,.3)_25%_27%,transparent_28%_39%,rgba(95,127,102,.38)_40%_42%,transparent_43%)]" /></div>
          </div>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {dict.features.items.map((item, i) => {
            const Icon = featureIcons[i];
            return (
              <Reveal key={item.title} index={i} className="h-full">
                <Card className={`feature-editorial-card h-full p-6 ${i === 1 ? "bg-blush/35" : i === 2 ? "bg-lavender/30" : ""}`}>
                  <span className={`inline-flex size-12 items-center justify-center rounded-2xl ${featureTints[i]}`}>
                    <Icon className="size-6" />
                  </span>
                  <h3 className="mt-5 font-serif text-xl text-ink">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
                </Card>
              </Reveal>
            );
          })}
        </div>
        <div className="mt-6 grid gap-5 lg:grid-cols-[1.35fr_.65fr]">
          <div className="relative min-h-48 overflow-hidden rounded-[1.5rem] border border-line bg-sage-900 p-7 text-cream shadow-[var(--shadow-card)]"><div className="relative z-10 max-w-md"><CheckCircle2 className="size-6 text-gold-300" /><h3 className="mt-4 font-serif text-2xl">Todo el evento, en armonía.</h3><p className="mt-2 text-sm leading-6 text-cream/70">Invitación, invitados, respuestas y recuerdos conectados en una experiencia sencilla.</p></div><div className="absolute -right-10 -top-24 size-72 rounded-full border-[55px] border-sage-600/25" /></div>
          <figure className="relative min-h-48 overflow-hidden rounded-[1.5rem] border-[6px] border-surface shadow-[var(--shadow-card)]"><Image src="/brand/dashboard-moodboard.png" alt="Collage de distintos tipos de celebraciones" fill sizes="500px" className="object-cover object-[85%_83%]" /><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 to-transparent p-5 pt-12 text-sm font-medium text-cream">Momentos de todos los tamaños.</div></figure>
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
          {u.items.map((item, i) => (
            <Reveal key={item.name} index={i}>
              <div className="flex h-full flex-col items-center gap-3 rounded-2xl border border-line/70 bg-surface/70 px-4 py-7 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-card)]">
                <span className="text-3xl" aria-hidden>
                  {item.emoji}
                </span>
                <span className="text-sm font-medium text-ink-soft">{item.name}</span>
              </div>
            </Reveal>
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
              <Reveal index={i} className="h-full">
                <Card className="h-full p-7">
                  <span className="inline-flex size-11 items-center justify-center rounded-full bg-gradient-to-b from-sage-400 to-sage-600 font-serif text-lg text-cream shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 font-serif text-xl text-ink">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{step.description}</p>
                </Card>
              </Reveal>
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
        <Reveal>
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
        </Reveal>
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
