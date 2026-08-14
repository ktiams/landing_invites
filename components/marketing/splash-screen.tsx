"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/components/brand-mark";

const DURATION_MS = 2000;
const STEPS = 100;

// Module-level flag: play on a full page load, but skip on client-side
// navigations within the same session. It is only ever set from the client
// effect, so SSR always renders the overlay and hydration stays consistent.
let splashPlayed = false;

/**
 * Full-screen intro overlay that counts 0 → 100, then fades away.
 */
export function SplashScreen({ label }: { label?: string }) {
  const [count, setCount] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [done, setDone] = useState(splashPlayed);

  useEffect(() => {
    if (splashPlayed) return;

    document.body.style.overflow = "hidden";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      splashPlayed = true;
      setExiting(true);
      window.setTimeout(() => {
        setDone(true);
        document.body.style.overflow = "";
      }, 700);
    };

    let interval = 0;
    let reducedTimer = 0;
    if (reduce) {
      reducedTimer = window.setTimeout(() => {
        setCount(STEPS);
        finish();
      }, 200);
    } else {
      let current = 0;
      interval = window.setInterval(() => {
        current += 1;
        setCount(current);
        if (current >= STEPS) {
          window.clearInterval(interval);
          window.setTimeout(finish, 200);
        }
      }, DURATION_MS / STEPS);
    }

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(reducedTimer);
      document.body.style.overflow = "";
    };
  }, []);

  if (done) return null;

  return (
    <div
      aria-hidden="true"
      className={`splash-screen fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden bg-cream p-6 transition-opacity duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] md:p-10 ${
        exiting ? "opacity-0" : "opacity-100"
      }`}
      style={{
        backgroundImage:
          "radial-gradient(ellipse 80% 55% at 12% -5%, rgba(220,231,220,.55), transparent 60%), radial-gradient(ellipse 70% 50% at 100% 0%, rgba(220,206,240,.35), transparent 55%), radial-gradient(ellipse 90% 60% at 50% 105%, rgba(246,215,217,.4), transparent 60%)",
      }}
    >
      <div className="flex items-center justify-between">
        <span className="rounded-xl border border-line/60 bg-parchment/65 px-3 py-2 shadow-[var(--shadow-soft)]">
          <Logo />
        </span>
        <span className="hidden font-serif text-lg italic text-gold-600 sm:block md:text-xl">
          celebrate beautifully
        </span>
      </div>

      <div className="flex items-end justify-between gap-4">
        <div>
          {label && (
            <p className="mb-2 max-w-[16ch] font-serif text-xl leading-tight text-ink-soft md:mb-4 md:text-3xl">
              {label}
            </p>
          )}
          <span className="flex items-baseline gap-1 font-sans font-semibold leading-none tracking-tight text-ink tabular-nums">
            <span className="text-7xl md:text-9xl">{count}</span>
            <span className="text-2xl text-gold-500 md:text-4xl">%</span>
          </span>
        </div>
        <span className="mb-2 hidden font-serif text-sm text-muted sm:block md:mb-4">
          {String(count).padStart(3, "0")} / 100
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-sage-100">
        <div
          className="h-full bg-gradient-to-r from-gold-300 to-gold-500 transition-[width] duration-100 ease-linear"
          style={{ width: `${count}%` }}
        />
      </div>
    </div>
  );
}
