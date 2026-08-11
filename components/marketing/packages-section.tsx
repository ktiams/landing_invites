import Link from "next/link";
import { Check, MapPin, Sparkles } from "lucide-react";
import { Container, Section } from "@/components/ui/container";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { SectionHeading } from "./sections";
import { Reveal } from "./reveal";
import { formatPrice, cn } from "@/lib/utils";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";

/** Prices come from the `packages` table (nullable until the operator confirms). */
export interface PackagePrices {
  simple: number | null;
  luxe: number | null;
}

export function PackagesSection({
  dict,
  locale,
  prices,
}: {
  dict: Dictionary;
  locale: Locale;
  prices?: PackagePrices;
}) {
  const p = dict.packages;

  const tiers = [
    {
      key: "simple" as const,
      plan: p.plans.simple,
      priceCents: prices?.simple ?? null,
      featured: false,
      cta: p.cta,
      ctaVariant: "cream" as const,
      badge: null,
      badgeIcon: Sparkles,
    },
    {
      key: "luxe" as const,
      plan: p.plans.luxe,
      priceCents: prices?.luxe ?? null,
      featured: true,
      cta: p.ctaLuxe,
      ctaVariant: "primary" as const,
      badge: p.mostPopular,
      badgeIcon: Sparkles,
    },
    {
      key: "destination" as const,
      plan: p.destination,
      priceCents: null,
      featured: false,
      cta: p.destination.cta,
      ctaVariant: "cream" as const,
      badge: p.destination.badge,
      badgeIcon: MapPin,
    },
  ];

  return (
    <Section id="packages">
      <Container>
        <SectionHeading eyebrow={p.eyebrow} title={p.title} subtitle={p.subtitle} />
        <div className="mx-auto mt-12 grid max-w-6xl gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tiers.map((tier, i) => {
            const price = formatPrice(tier.priceCents, { locale, fallback: "" });
            const BadgeIcon = tier.badgeIcon;
            return (
              <Reveal key={tier.key} index={i} className="h-full">
              <div
                className={cn(
                  "relative flex h-full flex-col rounded-[1.75rem] border bg-surface p-8 transition-transform duration-300 hover:-translate-y-1",
                  tier.featured
                    ? "border-gold-300 shadow-[var(--shadow-lifted)] ring-1 ring-gold-200"
                    : "border-line/80 shadow-[var(--shadow-card)]",
                )}
              >
                {tier.badge && (
                  <Badge variant="gold" size="md" className="absolute -top-3 left-8 shadow-sm">
                    <BadgeIcon className="size-3.5" />
                    {tier.badge}
                  </Badge>
                )}

                <h3 className="font-serif text-2xl text-ink">{tier.plan.name}</h3>
                <p className="mt-1.5 text-sm text-muted">{tier.plan.tagline}</p>

                <div className="mt-6 flex items-end gap-2">
                  {price ? (
                    <>
                      <span className="font-serif text-4xl text-ink">{price}</span>
                      <span className="mb-1 text-sm text-muted">{p.perEvent}</span>
                    </>
                  ) : (
                    <span className="text-lg font-medium text-muted">{p.priceComingSoon}</span>
                  )}
                </div>

                <ul className="mt-7 flex-1 space-y-3">
                  {tier.plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-sm text-ink-soft">
                      <span
                        className={cn(
                          "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full",
                          tier.featured ? "bg-gold-100 text-gold-700" : "bg-sage-100 text-sage-700",
                        )}
                      >
                        <Check className="size-3.5" strokeWidth={2.5} />
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>

                <Link
                  href="/signup"
                  className={cn(buttonVariants({ variant: tier.ctaVariant, size: "lg" }), "mt-8 w-full")}
                >
                  {tier.cta}
                </Link>
              </div>
              </Reveal>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
