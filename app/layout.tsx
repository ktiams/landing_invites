import type { Metadata } from "next";
import { Poppins, Playfair_Display } from "next/font/google";
import { AttributionCapture } from "@/components/attribution-capture";
import { getPublicAppUrl } from "@/lib/env";
import { getLocale } from "@/lib/i18n/server";
import { brand } from "@/lib/brand";
import "./globals.css";

const bodyFont = Poppins({ subsets: ["latin"], variable: "--font-body", weight: ["400", "500", "600"] });
const displayFont = Playfair_Display({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  metadataBase: new URL(getPublicAppUrl()),
  title: {
    default: `${brand.name} — ${brand.tagline.es}`,
    template: `%s · ${brand.name}`,
  },
  description:
    "Invitaciones digitales preciosas, RSVP sin fricción, recordatorios automáticos y un álbum privado de recuerdos. Crea eventos inolvidables.",
  openGraph: {
    type: "website",
    siteName: brand.name,
    title: `${brand.name} — ${brand.tagline.es}`,
    description: "Invitaciones digitales preciosas, RSVP sin fricción y recuerdos que se guardan solos.",
  },
  twitter: {
    card: "summary_large_image",
  },
  robots: { index: true, follow: true },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body className={`${bodyFont.variable} ${displayFont.variable}`}>
        {children}
        <AttributionCapture />
      </body>
    </html>
  );
}
