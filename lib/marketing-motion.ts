"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

/** Shared easing used by the reveal/mask effects (matches the design language). */
export const REVEAL_EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

/**
 * Fires once when the element scrolls into view. Respects `prefers-reduced-motion`
 * (reveals immediately) and degrades gracefully where IntersectionObserver is missing.
 */
export function useInViewOnce<T extends HTMLElement = HTMLDivElement>(threshold = 0.15) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || inView) return;

    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const revealNow = window.setTimeout(() => setInView(true), 0);
      return () => window.clearTimeout(revealNow);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, inView]);

  return { ref, inView };
}

/**
 * Reveals a group of children with a staggered delay once the container enters view.
 * Attach `containerRef` to the section and spread `getAnimStyle(i)` on each child.
 */
export function useStaggeredReveal(threshold = 0.15) {
  const { ref: containerRef, inView: visible } = useInViewOnce<HTMLDivElement>(threshold);

  const getAnimStyle = (index: number): CSSProperties => ({
    opacity: visible ? 1 : 0,
    transform: visible ? "translateY(0)" : "translateY(24px)",
    transition: `opacity 0.6s ${REVEAL_EASE} ${index * 120}ms, transform 0.6s ${REVEAL_EASE} ${index * 120}ms`,
  });

  return { containerRef, getAnimStyle, visible };
}

/** Loads an image and reports its natural pixel size (null until decoded). */
export function useImageNaturalSize(src: string) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    if (!src) return;
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (active) setSize({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.src = src;
    return () => {
      active = false;
    };
  }, [src]);

  return size;
}

/** Tracks a media query (defaults to the design's single 767px breakpoint). */
export function useIsMobile(query = "(max-width: 767px)") {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setIsMobile(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);

  return isMobile;
}
