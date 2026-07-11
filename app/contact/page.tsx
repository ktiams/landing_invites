import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MessageCircle, ArrowLeft } from "lucide-react";
import { Container, Section } from "@/components/ui/container";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { brand } from "@/lib/brand";

export const metadata: Metadata = { title: "Contacto" };

const copy = {
  es: {
    eyebrow: "Contacto",
    title: "Estamos para ayudarte",
    subtitle: "¿Dudas sobre paquetes, eventos o algo especial en mente? Escríbenos y te respondemos pronto.",
    emailTitle: "Escríbenos",
    emailDesc: "Para dudas, soporte y solicitudes especiales.",
    whatsappTitle: "WhatsApp",
    whatsappDesc: "Muy pronto podrás escribirnos directo por WhatsApp.",
    back: "Volver al inicio",
  },
  en: {
    eyebrow: "Contact",
    title: "We're here to help",
    subtitle: "Questions about packages, events, or something special in mind? Write to us and we'll reply soon.",
    emailTitle: "Email us",
    emailDesc: "For questions, support, and special requests.",
    whatsappTitle: "WhatsApp",
    whatsappDesc: "Soon you'll be able to reach us directly on WhatsApp.",
    back: "Back to home",
  },
};

export default async function ContactPage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const c = copy[locale];

  return (
    <>
      <SiteHeader dict={dict} locale={locale} />
      <main>
        <Section>
          <Container size="narrow" className="text-center">
            <p className="eyebrow">{c.eyebrow}</p>
            <h1 className="mt-3 font-serif text-[clamp(2.2rem,5vw,3.5rem)] leading-tight text-ink">
              {c.title}
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-lg text-muted">{c.subtitle}</p>

            <div className="mt-12 grid gap-5 sm:grid-cols-2">
              <Card className="p-8 text-center">
                <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-sage-100 text-sage-700">
                  <Mail className="size-6" />
                </span>
                <h2 className="mt-4 font-serif text-xl text-ink">{c.emailTitle}</h2>
                <p className="mt-2 text-sm text-muted">{c.emailDesc}</p>
                <a
                  href={`mailto:${brand.supportEmail}`}
                  className="mt-4 inline-block font-medium text-gold-600 hover:text-gold-700 hover:underline"
                >
                  {brand.supportEmail}
                </a>
              </Card>

              <Card className="p-8 text-center opacity-80">
                <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-gold-100 text-gold-700">
                  <MessageCircle className="size-6" />
                </span>
                <h2 className="mt-4 font-serif text-xl text-ink">{c.whatsappTitle}</h2>
                <p className="mt-2 text-sm text-muted">{c.whatsappDesc}</p>
              </Card>
            </div>

            <Link href="/" className={`${buttonVariants({ variant: "ghost", size: "md" })} mt-12`}>
              <ArrowLeft />
              {c.back}
            </Link>
          </Container>
        </Section>
      </main>
      <SiteFooter dict={dict} />
    </>
  );
}
