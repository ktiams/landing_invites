import { ChevronDown } from "lucide-react";
import { Container, Section } from "@/components/ui/container";
import { SectionHeading } from "./sections";
import { Reveal } from "./reveal";
import type { Dictionary } from "@/lib/i18n";

export function FaqSection({ dict }: { dict: Dictionary }) {
  const f = dict.faq;
  return (
    <Section id="faq" className="bg-gradient-to-b from-transparent via-lavender/15 to-transparent">
      <Container size="narrow">
        <SectionHeading eyebrow={f.eyebrow} title={f.title} />
        <div className="mt-10 space-y-3">
          {f.items.map((item, i) => (
            <Reveal key={item.q} index={i}>
              <details className="group rounded-2xl border border-line/80 bg-surface shadow-[var(--shadow-soft)] transition-shadow open:shadow-[var(--shadow-card)]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 text-left font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown className="size-5 shrink-0 text-muted transition-transform duration-300 group-open:rotate-180" />
                </summary>
                <p className="px-6 pb-5 text-sm leading-relaxed text-muted">{item.a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}
