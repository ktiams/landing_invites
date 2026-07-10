import type { Metadata } from "next";
import { Poppins, Playfair_Display } from "next/font/google";
import "./globals.css";

const bodyFont = Poppins({ subsets: ["latin"], variable: "--font-body", weight: ["400", "500", "600"] });
const displayFont = Playfair_Display({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "Digital Invitations",
  description: "Beautiful invitations. Effortless planning. Unforgettable celebrations.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className={`${bodyFont.variable} ${displayFont.variable}`}>{children}</body>
    </html>
  );
}
