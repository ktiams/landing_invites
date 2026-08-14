"use client";

import type { CSSProperties, ReactNode } from "react";
import { REVEAL_EASE, useInViewOnce } from "@/lib/marketing-motion";

/**
 * Wraps content so it fades + slides up when it scrolls into view.
 * Pass an `index` to stagger siblings; safe inside server components.
 */
export function Reveal({
  children,
  index = 0,
  threshold = 0.15,
  className,
}: {
  children: ReactNode;
  index?: number;
  threshold?: number;
  className?: string;
}) {
  const { ref, inView } = useInViewOnce<HTMLDivElement>(threshold);

  const style: CSSProperties = {
    opacity: inView ? 1 : 0,
    transform: inView ? "translateY(0)" : "translateY(24px)",
    transition: `opacity 0.6s ${REVEAL_EASE} ${index * 120}ms, transform 0.6s ${REVEAL_EASE} ${index * 120}ms`,
  };

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  );
}
