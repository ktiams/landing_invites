"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useImageNaturalSize, useInViewOnce } from "@/lib/marketing-motion";

export type CelebrationCategory = {
  id: string;
  label: string;
  headline: string;
  subheadline: string;
  description: string;
  image: string;
  focalX: number;
  focalY: number;
  tone: "romantic" | "joyful" | "royal" | "soft" | "academic" | "corporate" | "intimate" | "holiday" | "night" | "reveal" | "engagement";
  featured?: boolean;
};

type CardBox = { x: number; y: number; width: number; height: number };
type Measurements = { width: number; height: number; cards: Record<string, CardBox> };

export function CelebrationMosaic({ categories, eyebrow, title, exploreLabel }: { categories: CelebrationCategory[]; eyebrow: string; title: string; exploreLabel: string }) {
  const { ref: sectionRef, inView: visible } = useInViewOnce<HTMLDivElement>(0.14);
  const cardRefs = useRef(new Map<string, HTMLDivElement>());
  const [measurements, setMeasurements] = useState<Measurements>({ width: 0, height: 0, cards: {} });
  const sharedImage = categories[0]?.image ?? "";
  const natural = useImageNaturalSize(sharedImage);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const root = section.getBoundingClientRect();
        const cards: Record<string, CardBox> = {};
        cardRefs.current.forEach((node, id) => {
          const box = node.getBoundingClientRect();
          cards[id] = { x: box.left - root.left, y: box.top - root.top, width: box.width, height: box.height };
        });
        setMeasurements({ width: root.width, height: root.height, cards });
      });
    };
    const resize = new ResizeObserver(measure);
    resize.observe(section);
    cardRefs.current.forEach((node) => resize.observe(node));
    measure();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [sectionRef]);

  // Aspect-preserving "masked card": the image is scaled to *cover* the whole
  // section, then each card reveals its own window into that single plane.
  const backgroundFor = (category: CelebrationCategory): CSSProperties => {
    const card = measurements.cards[category.id];
    const base: CSSProperties = { backgroundImage: `url(${category.image})`, backgroundRepeat: "no-repeat" };
    if (!card || measurements.width === 0 || !natural) {
      return { ...base, backgroundSize: "cover", backgroundPosition: `${category.focalX}% ${category.focalY}%` };
    }
    const scale = Math.max(measurements.width / natural.width, measurements.height / natural.height);
    const renderW = natural.width * scale;
    const renderH = natural.height * scale;
    return {
      ...base,
      backgroundSize: `${renderW.toFixed(1)}px ${renderH.toFixed(1)}px`,
      backgroundPosition: `${category.focalX}% ${category.focalY}%`,
    };
  };

  return <section className="mosaic-section" id="use-cases">
    <div className="mosaic-intro"><p className="eyebrow">{eyebrow}</p><h2>{title}</h2><span className="mosaic-gold-line" /></div>
    <div ref={sectionRef} className={cn("celebration-mosaic", visible && "is-visible")}>
      {categories.map((category, index) => (
        <div key={category.id} ref={(node) => { if (node) cardRefs.current.set(category.id, node); else cardRefs.current.delete(category.id); }} className={cn("shared-image-card", `mosaic-card-${index + 1}`, `tone-${category.tone}`, category.featured && "is-featured")} style={{ transitionDelay: `${index * 95}ms` }}>
          <div className="shared-image" style={backgroundFor(category)} />
          <div className="shared-image-overlay" />
          <div className="mosaic-card-content"><span>{category.label}</span><div><h3>{category.headline}</h3><em>{category.subheadline}</em><p>{category.description}</p></div><a href="#features" aria-label={`${exploreLabel}: ${category.label}`}><ArrowUpRight /></a></div>
        </div>
      ))}
    </div>
    <div className="mosaic-category-strip">{categories.map((item) => <a key={item.id} href="#features">{item.label}</a>)}<a href="#use-cases">{exploreLabel} <ArrowUpRight /></a></div>
  </section>;
}
