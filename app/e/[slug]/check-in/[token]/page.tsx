import type { Metadata } from "next";
import { toString as qrToString } from "qrcode";
import { BrandMark } from "@/components/brand-mark";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPublicEventBySlug } from "@/lib/public-event";
import { hashGuestToken } from "@/lib/guest-token";
import { getDictionary } from "@/lib/i18n";
import { getServerEnv } from "@/lib/env";

export const metadata: Metadata = {
  title: "Pase de entrada",
  robots: { index: false, follow: false },
};

/**
 * Guest entry pass: a personal, non-transferable QR shown at the door.
 * The QR encodes this same URL; the host scanner extracts the token.
 */
export default async function GuestPassPage({
  params,
}: {
  params: Promise<{ slug: string; token: string }>;
}) {
  const { slug, token } = await params;
  const event = await getPublicEventBySlug(slug);

  // Token lookup runs server-side against the hash; the plaintext never persists.
  const admin = createAdminClient();
  const { data: guest } = event
    ? await admin
        .from("guests")
        .select("id, full_name, max_companions, rsvps(status), guest_companions(id)")
        .eq("event_id", event.id)
        .eq("invitation_token_hash", hashGuestToken(token))
        .maybeSingle()
    : { data: null };

  const dict = getDictionary(event?.locale ?? "es");
  const t = dict.checkin.pass;

  if (!event || !guest || event.status !== "published") {
    return (
      <main className="flex min-h-screen items-center justify-center px-5">
        <div className="max-w-sm rounded-[2rem] border border-line/80 bg-parchment p-10 text-center shadow-[var(--shadow-card)]">
          <div className="text-4xl" aria-hidden>
            🎫
          </div>
          <p className="mt-4 text-muted">{t.invalid}</p>
        </div>
      </main>
    );
  }

  const passUrl = `${getServerEnv().NEXT_PUBLIC_APP_URL}/e/${slug}/check-in/${token}`;
  const qrSvg = await qrToString(passUrl, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    color: { dark: "#243126", light: "#00000000" },
  });

  const companions = guest.guest_companions?.length ?? 0;
  const dateLocale = event.locale === "es" ? "es-MX" : "en-US";
  const dateFormatted = new Intl.DateTimeFormat(dateLocale, {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: event.timezone,
  }).format(new Date(event.starts_at));

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm overflow-hidden rounded-[2rem] border border-line/80 bg-parchment text-center shadow-[var(--shadow-lifted)]">
        <div className="border-b border-dashed border-line bg-surface/70 px-8 py-6">
          <p className="eyebrow">{t.title}</p>
          <h1 className="mt-2 font-serif text-2xl leading-snug text-ink">{event.title}</h1>
          <p className="mt-1.5 text-xs capitalize text-muted">{dateFormatted}</p>
        </div>

        <div className="px-8 py-7">
          <div
            className="mx-auto w-52 rounded-2xl bg-white p-3 shadow-[var(--shadow-soft)] [&_svg]:h-auto [&_svg]:w-full"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <p className="mt-5 font-serif text-xl text-ink">{guest.full_name}</p>
          {companions > 0 && (
            <p className="mt-1 text-xs text-muted">
              {t.companionsIncluded.replace("{n}", String(companions))}
            </p>
          )}
          <p className="mt-4 text-xs text-muted">{t.instructions}</p>
        </div>

        <div className="flex items-center justify-center gap-1.5 border-t border-line/60 bg-surface/60 py-3 text-xs text-muted">
          <BrandMark className="size-4" />
          <span>{dict.hero.title}</span>
        </div>
      </div>
    </main>
  );
}
