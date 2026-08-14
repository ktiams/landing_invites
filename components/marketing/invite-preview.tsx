import Image from "next/image";
import { Camera, Check, Clock3, QrCode, Send, Users } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { cn } from "@/lib/utils";

export function InvitePreview({ className }: { className?: string }) {
  return (
    <div className={cn("hero-product-scene", className)}>
      <div className="hero-orbit hero-orbit-one" /><div className="hero-orbit hero-orbit-two" />
      <figure className="celebration-photo photo-one"><Image src="/brand/dashboard-moodboard.png" alt="Celebración elegante" fill sizes="180px" className="object-cover object-[86%_82%]" /></figure>
      <figure className="celebration-photo photo-two"><Image src="/brand/dashboard-moodboard.png" alt="Decoración para una celebración" fill sizes="150px" className="object-cover object-[45%_10%]" /></figure>

      <div className="invite-phone">
        <div className="invite-phone-screen">
          <div className="invite-phone-notch" />
          <div className="invite-photo"><Image src="/brand/dashboard-moodboard.png" alt="Mesa preparada para una celebración" fill sizes="320px" className="object-cover object-[82%_83%]" /><div className="absolute inset-0 bg-gradient-to-t from-parchment via-transparent to-transparent" /></div>
          <div className="relative -mt-10 px-6 pb-7 text-center">
            <span className="inline-flex size-12 items-center justify-center rounded-full border border-gold-200 bg-parchment shadow-[var(--shadow-soft)]"><BrandMark className="size-7" /></span>
            <p className="mt-3 text-2xs font-semibold uppercase tracking-[.28em] text-gold-600">Estás invitado</p>
            <h3 className="mt-2 font-serif text-[1.8rem] italic leading-[1.05] text-ink">Buenos momentos<br />& grandes amigos</h3>
            <p className="mt-4 text-xs font-medium text-ink-soft">Sábado, 20 de julio · 5:00 pm</p><p className="mt-1 text-2xs text-muted">Jardín Las Rosas · Orlando, FL</p>
            <span className="mt-5 inline-flex h-10 items-center rounded-xl border border-gold-500 bg-gradient-to-b from-gold-200 to-gold-400 px-5 text-xs font-semibold text-gold-900 shadow-[inset_0_1px_0_#fff8,0_5px_12px_-5px_#7d5620]">Confirmar asistencia</span>
          </div>
        </div>
      </div>

      <div className="float-card float-rsvp"><span className="float-icon bg-sage-100 text-sage-700"><Check /></span><div><b>RSVP confirmado</b><small>María y 2 acompañantes</small></div></div>
      <div className="float-card float-guests"><span className="float-icon bg-blush text-[#87575b]"><Users /></span><div><b>128 invitados</b><small>92% respondieron</small></div></div>
      <div className="float-card float-photos"><span className="float-icon bg-lavender text-[#65547e]"><Camera /></span><div><b>248 recuerdos</b><small>Fotos compartidas</small></div></div>
      <div className="float-card float-qr"><span className="float-icon bg-gold-100 text-gold-700"><QrCode /></span><div><b>Check-in listo</b><small>Acceso con QR</small></div></div>
      <div className="float-card float-share"><span className="float-icon bg-sage-100 text-sage-700"><Send /></span><div><b>Invitación enviada</b><small>Compartida por WhatsApp</small></div></div>
      <div className="float-card float-count"><span className="float-icon bg-blush text-[#87575b]"><Clock3 /></span><div><b>12 días</b><small>Para celebrar</small></div></div>
    </div>
  );
}
