import { BrandMark } from "@/components/brand-mark";
import { cn } from "@/lib/utils";

/**
 * A self-contained phone mockup showing a sample invitation — the hero's
 * signature visual, echoing the moodboard's mobile preview. No external assets.
 */
export function InvitePreview({ className }: { className?: string }) {
  return (
    <div className={cn("relative mx-auto w-[280px] sm:w-[320px]", className)}>
      {/* Soft glow behind the device */}
      <div
        aria-hidden
        className="absolute -inset-10 -z-10 rounded-full bg-gradient-to-br from-sage-200/60 via-blush/40 to-lavender/50 blur-3xl"
      />

      {/* Phone frame */}
      <div className="relative rounded-[2.6rem] border border-line bg-ink/90 p-2.5 shadow-[var(--shadow-lifted)]">
        <div className="overflow-hidden rounded-[2.1rem] bg-parchment">
          {/* Notch */}
          <div className="relative flex justify-center pt-2.5">
            <div className="h-1.5 w-16 rounded-full bg-ink/15" />
          </div>

          {/* Invitation card */}
          <div className="relative px-6 pb-7 pt-6 text-center">
            {/* Bunting */}
            <div aria-hidden className="mb-5 flex justify-center gap-1.5">
              {["bg-blush", "bg-sage-300", "bg-gold-200", "bg-lavender", "bg-sage-200", "bg-blush"].map(
                (c, i) => (
                  <span
                    key={i}
                    className={cn("h-3 w-3 rounded-b-full", c)}
                    style={{ transform: `translateY(${i % 2 ? 2 : 0}px)` }}
                  />
                ),
              )}
            </div>

            <p className="text-2xs uppercase tracking-[0.28em] text-gold-600">Estás invitado a</p>

            <h3 className="mt-3 font-serif text-[1.7rem] leading-tight text-ink">
              Buenos momentos
              <br />& grandes amigos
            </h3>

            <div className="my-4 flex items-center justify-center gap-2 text-gold-500">
              <span className="h-px w-8 bg-current opacity-40" />
              <BrandMark className="size-5" />
              <span className="h-px w-8 bg-current opacity-40" />
            </div>

            <p className="text-sm font-medium text-ink-soft">Sábado, 20 de julio · 5:00 pm</p>
            <p className="mt-1 text-xs text-muted">Jardín Las Rosas · Orlando, FL</p>

            <div className="mt-6">
              <span className="emoji inline-flex h-10 items-center justify-center rounded-pill bg-gradient-to-b from-gold-300 to-gold-500 px-6 text-sm font-medium text-[var(--color-accent-foreground)] shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
                Confirmar asistencia
              </span>
            </div>

            {/* RSVP tally chips */}
            <div className="mt-5 flex justify-center gap-2 text-2xs">
              <span className="rounded-pill bg-sage-100 px-2.5 py-1 font-medium text-sage-700">
                42 confirmados
              </span>
              <span className="rounded-pill bg-blush px-2.5 py-1 font-medium text-[#8a5a5e]">
                8 pendientes
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Floating accent chips */}
      <div
        aria-hidden
        className="absolute -left-6 top-16 hidden animate-[fade-in_1s_ease] rounded-2xl border border-line bg-surface/90 px-3 py-2 text-xs font-medium text-ink shadow-[var(--shadow-card)] backdrop-blur sm:block"
      >
        📸 128 fotos
      </div>
      <div
        aria-hidden
        className="absolute -right-5 bottom-24 hidden animate-[fade-in_1.4s_ease] rounded-2xl border border-line bg-surface/90 px-3 py-2 text-xs font-medium text-ink shadow-[var(--shadow-card)] backdrop-blur sm:block"
      >
        ✓ Check-in con QR
      </div>
    </div>
  );
}
