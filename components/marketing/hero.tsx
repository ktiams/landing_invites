"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n";

type Role = "center" | "left" | "right" | "back";

type Slide = {
  id: string;
  src: string;
  videoSrc?: string;
  /** Native media ratio used to avoid cropping videos inside the phone. */
  frameRatio?: string;
  /** Giant ghost word behind the phones. */
  ghost: { es: string; en: string };
  /** Event name shown on the active phone + switcher. */
  name: { es: string; en: string };
  /** Sample date printed on the invitation. */
  when: string;
  /** Page tint for this slide. */
  bg: string;
  /** Soft radial accent color. */
  glow: string;
  /** object-position for the portrait crop of a landscape photo. */
  object: string;
};

const SLIDES: Slide[] = [
  {
    id: "boda",
    src: "/brand/invitations/boda.png",
    videoSrc: "/brand/invitations/wedding_scroll.mp4",
    frameRatio: "492 / 946",
    ghost: { es: "BODAS", en: "WEDDINGS" },
    name: { es: "Boda", en: "Wedding" },
    when: "12 · 09 · 2026",
    bg: "#ece0c8",
    glow: "rgba(201,154,68,0.34)",
    object: "54% 30%",
  },
  {
    id: "cumple",
    src: "/brand/invitations/cumple.png",
    videoSrc: "/brand/invitations/cumple_charlotta.mp4",
    frameRatio: "526 / 882",
    ghost: { es: "CUMPLEAÑOS", en: "BIRTHDAYS" },
    name: { es: "Cumpleaños", en: "Birthday" },
    when: "05 · 07 · 2026",
    bg: "#cfe0cb",
    glow: "rgba(95,127,102,0.30)",
    object: "50% 44%",
  },
  {
    id: "quince",
    src: "/brand/invitations/quince.png",
    videoSrc: "/brand/invitations/quinceanera_scrollvideo.mp4",
    frameRatio: "632 / 946",
    ghost: { es: "QUINCE", en: "SWEET XV" },
    name: { es: "Quinceañera", en: "Quinceañera" },
    when: "18 · 10 · 2026",
    bg: "#ecd7d8",
    glow: "rgba(224,150,170,0.32)",
    object: "66% 32%",
  },
];

const EASE = "cubic-bezier(0.4, 0, 0.2, 1)";
const DURATION = 700;
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.09'/%3E%3C/svg%3E\")";

function phoneLayout(role: Role, isMobile: boolean, frameRatio = "0.5 / 1"): CSSProperties {
  const base: CSSProperties = {
    position: "absolute",
    aspectRatio: frameRatio,
    left: "50%",
    transform: "translateX(-50%)",
    transition: [
      `transform ${DURATION}ms ${EASE}`,
      `filter ${DURATION}ms ${EASE}`,
      `opacity ${DURATION}ms ${EASE}`,
      `left ${DURATION}ms ${EASE}`,
      `height ${DURATION}ms ${EASE}`,
      `bottom ${DURATION}ms ${EASE}`,
    ].join(", "),
    willChange: "transform, filter, opacity, left, height, bottom",
  };
  switch (role) {
    case "center":
      return { ...base, height: isMobile ? "44%" : "86%", bottom: isMobile ? "12%" : "3%", filter: "none", opacity: 1, zIndex: 20 };
    case "left":
      return { ...base, left: isMobile ? "17%" : "27%", height: isMobile ? "14%" : "30%", bottom: isMobile ? "26%" : "13%", filter: "blur(2px)", opacity: 0.82, zIndex: 10 };
    case "right":
      return { ...base, left: isMobile ? "83%" : "73%", height: isMobile ? "14%" : "30%", bottom: isMobile ? "26%" : "13%", filter: "blur(2px)", opacity: 0.82, zIndex: 10 };
    case "back":
    default:
      return { ...base, height: isMobile ? "11%" : "23%", bottom: isMobile ? "27%" : "14%", filter: "blur(4px)", opacity: 0.9, zIndex: 5 };
  }
}

function Phone({ slide, role, isMobile, isCenter, kicker, name }: { slide: Slide; role: Role; isMobile: boolean; isCenter: boolean; kicker: string; name: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isCenter) {
      video.currentTime = 0;
      void video.play().catch(() => undefined);
    } else {
      video.pause();
      video.currentTime = 0;
    }
  }, [isCenter]);

  return (
    <div style={phoneLayout(role, isMobile, slide.frameRatio)}>
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          borderRadius: "min(2.4rem, 8%)",
          padding: "min(0.5rem, 2.4%)",
          background: "linear-gradient(150deg, #3a4038, #1f2922 55%, #59635a)",
          boxShadow: "inset 0 0 0 1px rgba(0,0,0,.5), inset 0 1px 1px rgba(255,255,255,.45), 0 42px 72px -32px rgba(31,41,34,.62)",
        }}
      >
        <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: "min(2rem, 6.4%)", overflow: "hidden", backgroundColor: "var(--color-parchment)" }}>
          {slide.videoSrc ? (
            <video
              ref={videoRef}
              src={slide.videoSrc}
              poster={slide.src}
              aria-label={name}
              loop
              muted
              playsInline
              preload="metadata"
              className="absolute inset-0 size-full object-cover"
              style={{ objectPosition: "center center" }}
            />
          ) : (
            <Image
              src={slide.src}
              alt={name}
              fill
              draggable={false}
              priority={slide.id === "boda"}
              loading={slide.id === "boda" ? undefined : "eager"}
              sizes="(max-width: 640px) 60vw, 380px"
              style={{ objectFit: "cover", objectPosition: slide.object }}
            />
          )}
          <div aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(24,30,22,.62), rgba(24,30,22,.05) 40%, transparent 60%)" }} />
          {/* notch */}
          <div aria-hidden style={{ position: "absolute", top: "3%", left: "50%", transform: "translateX(-50%)", width: "27%", height: "min(1.05rem, 2.5%)", borderRadius: "999px", background: "#141a15" }} />
          {/* invitation caption (only legible on the active phone) */}
          <div
            style={{
              position: "absolute", left: 0, right: 0, bottom: "6.5%", padding: "0 8%", textAlign: "center", color: "#fff",
              opacity: isCenter ? 1 : 0, transition: `opacity 480ms ${EASE}`,
            }}
          >
            <p style={{ fontFamily: "var(--font-sans)", fontSize: "0.58rem", fontWeight: 600, letterSpacing: "0.3em", textTransform: "uppercase", opacity: 0.85 }}>{kicker}</p>
            <p style={{ fontFamily: "var(--font-serif)", fontSize: "1.55rem", fontStyle: "italic", lineHeight: 1.08, margin: "0.35rem 0 0" }}>{name}</p>
            <p style={{ fontFamily: "var(--font-sans)", fontSize: "0.6rem", fontWeight: 500, letterSpacing: "0.14em", opacity: 0.9, marginTop: "0.4rem" }}>{slide.when}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Hero({ dict, locale = "es" }: { dict: Dictionary; locale?: string }) {
  const h = dict.hero;
  const es = locale !== "en";
  const kicker = es ? "Estás invitado" : "You're invited";

  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const isAnimating = useRef(false);
  const paused = useRef(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mqMobile = window.matchMedia("(max-width: 639px)");
    const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setIsMobile(mqMobile.matches);
    const syncR = () => setReduced(mqReduce.matches);
    sync();
    syncR();
    mqMobile.addEventListener("change", sync);
    mqReduce.addEventListener("change", syncR);
    return () => {
      mqMobile.removeEventListener("change", sync);
      mqReduce.removeEventListener("change", syncR);
    };
  }, []);

  const go = useCallback((dir: "next" | "prev") => {
    if (isAnimating.current) return;
    isAnimating.current = true;
    setActiveIndex((prev) => (dir === "next" ? (prev + 1) % SLIDES.length : (prev + SLIDES.length - 1) % SLIDES.length));
    window.setTimeout(() => { isAnimating.current = false; }, DURATION);
  }, []);

  const goTo = useCallback((index: number) => {
    if (isAnimating.current || index === activeIndex) return;
    isAnimating.current = true;
    setActiveIndex(index);
    window.setTimeout(() => { isAnimating.current = false; }, DURATION);
  }, [activeIndex]);

  // gentle autoplay — paused on hover/focus, disabled under reduced motion
  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      if (!paused.current) go("next");
    }, 5200);
    return () => window.clearInterval(id);
  }, [reduced, go]);

  const active = SLIDES[activeIndex];
  const roleOf = (i: number): Role =>
    i === activeIndex ? "center" : i === (activeIndex + 1) % SLIDES.length ? "right" : i === (activeIndex + SLIDES.length - 1) % SLIDES.length ? "left" : "back";

  return (
    <section
      aria-label={es ? "Invitaciones digitales para cada celebración" : "Digital invitations for every celebration"}
      onMouseEnter={() => { paused.current = true; }}
      onMouseLeave={() => { paused.current = false; }}
      onFocusCapture={() => { paused.current = true; }}
      onBlurCapture={() => { paused.current = false; }}
      className="relative w-full overflow-hidden"
      style={{ marginTop: "-4rem", minHeight: "100svh", backgroundColor: active.bg, transition: `background-color ${DURATION}ms ${EASE}`, fontFamily: "var(--font-sans)" }}
    >
      {/* per-slide radial glow */}
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ zIndex: 1, background: `radial-gradient(58% 52% at 50% 32%, ${active.glow}, transparent 70%)`, transition: `background ${DURATION}ms ${EASE}` }} />
      {/* film grain */}
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ zIndex: 2, opacity: 0.4, backgroundImage: GRAIN, backgroundSize: "200px 200px" }} />

      {/* giant ghost word */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 flex select-none justify-center" style={{ zIndex: 2, top: isMobile ? "7%" : "13%" }}>
        <span style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: "clamp(84px, 25vw, 340px)", lineHeight: 1, letterSpacing: "-0.03em", textTransform: "uppercase", whiteSpace: "nowrap", color: "rgba(255,255,255,0.5)" }}>
          {es ? active.ghost.es : active.ghost.en}
        </span>
      </div>

      {/* carousel */}
      <div className="absolute inset-0" style={{ zIndex: 3 }}>
        {SLIDES.map((slide, i) => {
          const role = roleOf(i);
          return <Phone key={slide.id} slide={slide} role={role} isMobile={isMobile} isCenter={role === "center"} kicker={kicker} name={es ? slide.name.es : slide.name.en} />;
        })}
      </div>

      {/* readability scrim for the copy corner */}
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ zIndex: 30, background: `radial-gradient(120% 90% at 0% 100%, ${active.bg} 8%, transparent 46%)`, transition: `background ${DURATION}ms ${EASE}` }} />

      {/* marketing copy */}
      <div className="absolute left-1/2 top-20 z-40 w-[min(88vw,22rem)] -translate-x-1/2 text-center sm:left-10 sm:top-auto sm:bottom-12 sm:translate-x-0 sm:text-left lg:left-16">
        <p className="text-2xs font-semibold uppercase tracking-[0.28em] text-gold-700">{h.eyebrow}</p>
        <h1 className="mt-3 font-serif text-[clamp(1.9rem,3.2vw,3rem)] font-medium leading-[1.02] tracking-[-0.02em] text-ink">{h.title}</h1>
        <div className="mt-4 hidden sm:block">
          <p className="font-serif text-xl font-semibold leading-tight text-ink">
            <span className="border-b-2 border-gold-500 pb-0.5">{h.customTitle}</span>
          </p>
          <p className="mt-2 max-w-xs text-xs font-medium leading-5 text-ink-soft/90">{h.customSubtitle}</p>
        </div>
        <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:items-center">
          <Link href="/signup" className={`${buttonVariants({ variant: "primary", size: "lg" })} group`}>
            {h.ctaPrimary}
            <ArrowRight className="transition-transform group-hover:translate-x-1" />
          </Link>
          <a href="#how-it-works" className="font-serif text-lg italic text-ink-soft underline-offset-4 transition-opacity hover:opacity-70">{h.ctaSecondary}</a>
        </div>
        <p className="mt-5 hidden items-center gap-2 rounded-pill border border-ink/10 bg-parchment/50 px-3.5 py-1.5 text-2xs font-medium text-muted sm:inline-flex">
          <Check className="size-3.5 text-sage-600" />
          {h.trust}
        </p>
      </div>

      {/* slide controls + current event */}
      <div className="absolute bottom-8 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-12 sm:right-10">
        <div className="flex items-center gap-2" role="tablist" aria-label={es ? "Elegir tipo de celebración" : "Choose a celebration type"}>
          {SLIDES.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={i === activeIndex}
              aria-label={es ? slide.name.es : slide.name.en}
              onClick={() => goTo(i)}
              className="rounded-full transition-all"
              style={{ width: i === activeIndex ? 26 : 8, height: 8, backgroundColor: i === activeIndex ? "var(--color-gold-500)" : "rgba(36,49,38,0.28)" }}
            />
          ))}
        </div>
        <div className="flex items-center gap-2.5">
          <span className="mr-1 font-serif text-base italic text-ink sm:text-lg">{es ? active.name.es : active.name.en}</span>
          <button
            type="button"
            onClick={() => go("prev")}
            aria-label={es ? "Anterior" : "Previous"}
            className="flex size-11 items-center justify-center rounded-full border-2 border-ink/25 text-ink transition-all hover:scale-105 hover:border-ink/50 hover:bg-ink/5 sm:size-12"
          >
            <ArrowLeft className="size-5" strokeWidth={2.25} />
          </button>
          <button
            type="button"
            onClick={() => go("next")}
            aria-label={es ? "Siguiente" : "Next"}
            className="flex size-11 items-center justify-center rounded-full border-2 border-ink/25 text-ink transition-all hover:scale-105 hover:border-ink/50 hover:bg-ink/5 sm:size-12"
          >
            <ArrowRight className="size-5" strokeWidth={2.25} />
          </button>
        </div>
      </div>
    </section>
  );
}
