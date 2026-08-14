import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Hero } from "@/components/marketing/hero";
import { CelebrationMosaic, type CelebrationCategory } from "@/components/marketing/celebration-mosaic";
import { SplashScreen } from "@/components/marketing/splash-screen";
import { Features, HowItWorks, FinalCta } from "@/components/marketing/sections";
import { PackagesSection } from "@/components/marketing/packages-section";
import { FaqSection } from "@/components/marketing/faq-section";
import { getDictionary } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { brand } from "@/lib/brand";
import { getPublicAppUrl } from "@/lib/env";

const categoryData = [
  ["wedding", "Boda", "Wedding", "Save the Date", "A beautiful chapter begins here.", "Una celebración donde cada detalle cuenta una historia de amor.", "romantic", 50, 50],
  ["birthday", "Cumpleaños", "Birthday", "Let's Celebrate!", "Another year. Another unforgettable memory.", "Cada cumpleaños merece una celebración tan única como la persona que la vive.", "joyful", 50, 50],
  ["quinceanera", "Quinceañera", "Quinceañera", "A Day to Remember", "One unforgettable night.", "Una noche única para celebrar el comienzo de una nueva etapa.", "royal", 65, 18],
  ["baby-shower", "Baby shower", "Baby shower", "A Little One is on the Way", "Tiny moments. Endless love.", "Celebra la llegada de quien cambiará todo para siempre.", "soft", 88, 86],
  ["graduation", "Graduación", "Graduation", "The Future Starts Today", "Celebrate every achievement.", "Cada esfuerzo merece una celebración inolvidable.", "academic", 55, 36],
  ["corporate", "Evento corporativo", "Corporate event", "Bringing People Together", "Where ideas become memorable experiences.", "Eventos diseñados para conectar personas y fortalecer marcas.", "corporate", 74, 68],
  ["anniversary", "Aniversario", "Anniversary", "Still Choosing Each Other", "Celebrating another beautiful chapter.", "Cada año merece volver a celebrarse.", "intimate", 38, 83],
  ["christmas", "Navidad", "Christmas", "Celebrate the Season", "Moments made to be shared.", "Porque los mejores regalos siempre son los recuerdos.", "holiday", 70, 79],
  ["halloween", "Halloween", "Halloween", "A Night Full of Surprises", "Dress up. Laugh louder.", "Una celebración divertida llena de momentos inolvidables.", "night", 58, 80],
  ["gender-reveal", "Gender reveal", "Gender reveal", "The Secret is Almost Out", "One surprise. Endless love.", "Comparte uno de los momentos más emocionantes con quienes más quieres.", "reveal", 87, 26],
  ["engagement", "Compromiso", "Engagement", "She Said Yes", "The beginning of forever.", "El primer capítulo de una historia inolvidable.", "engagement", 31, 79],
] as const;

export default async function HomePage() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const celebrationCategories: CelebrationCategory[] = categoryData.map(([id, esLabel, enLabel, headline, subheadline, description, tone, focalX, focalY], index) => ({ id, label: locale === "es" ? esLabel : enLabel, headline, subheadline, description, image: id === "wedding" ? "/brand/categories/wedding-v2.png" : id === "birthday" ? "/brand/categories/birthday-v2.png" : id === "quinceanera" ? "/brand/categories/quinceanera.png" : "/brand/dashboard-moodboard.png", focalX, focalY, tone, featured: index === 0 }));
  const jsonLd = { "@context": "https://schema.org", "@type": "WebSite", name: brand.name, url: getPublicAppUrl(), description: dict.hero.subtitle, inLanguage: locale };
  return <><SplashScreen label={locale === "es" ? "Preparando tu celebración" : "Setting the scene"} /><SiteHeader dict={dict} locale={locale} /><main><Hero dict={dict} locale={locale} /><CelebrationMosaic categories={celebrationCategories} eyebrow={locale === "es" ? "Una invitación para cada historia" : "An invitation for every story"} title={locale === "es" ? "Celebra a tu manera." : "Celebrate your way."} exploreLabel={locale === "es" ? "Explorar más" : "Explore more"} /><Features dict={dict} /><HowItWorks dict={dict} /><PackagesSection dict={dict} locale={locale} /><FaqSection dict={dict} /><FinalCta dict={dict} /></main><SiteFooter dict={dict} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} /></>;
}
