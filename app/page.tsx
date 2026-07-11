import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Hero } from "@/components/marketing/hero";
import { Features, UseCases, HowItWorks, FinalCta } from "@/components/marketing/sections";
import { PackagesSection } from "@/components/marketing/packages-section";
import { FaqSection } from "@/components/marketing/faq-section";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { brand } from "@/lib/brand";

export default async function HomePage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: brand.name,
    url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    description: dict.hero.subtitle,
    inLanguage: locale,
  };

  return (
    <>
      <SiteHeader dict={dict} locale={locale} />
      <main>
        <Hero dict={dict} />
        <Features dict={dict} />
        <UseCases dict={dict} />
        <HowItWorks dict={dict} />
        <PackagesSection dict={dict} locale={locale} />
        <FaqSection dict={dict} />
        <FinalCta dict={dict} />
      </main>
      <SiteFooter dict={dict} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </>
  );
}
