"use client";
import { useEffect, useRef } from "react";
import { Calendar, Camera, CheckCircle, Heart, Mail, QrCode, Sparkles, Users } from "lucide-react";
const ambientIcons = [Mail, Calendar, Users, Camera, Heart, QrCode, CheckCircle, Sparkles];
export function DashboardAmbientBackground() {
  const glowRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const glow = glowRef.current;
    if (!glow || window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.matchMedia("(pointer: coarse)").matches) return;
    let frame = 0; let targetX = innerWidth * .7; let targetY = innerHeight * .3; let x = targetX; let y = targetY;
    const move = (event: PointerEvent) => { targetX = event.clientX; targetY = event.clientY; };
    const tick = () => { x += (targetX - x) * .055; y += (targetY - y) * .055; glow.style.transform = `translate3d(${x - 350}px,${y - 350}px,0)`; frame = requestAnimationFrame(tick); };
    addEventListener("pointermove", move, { passive: true }); frame = requestAnimationFrame(tick);
    return () => { removeEventListener("pointermove", move); cancelAnimationFrame(frame); };
  }, []);
  return <div className="dashboard-ambient" aria-hidden="true"><div className="ambient-glow ambient-glow-sage"/><div className="ambient-glow ambient-glow-champagne"/><div className="ambient-glow ambient-glow-ivory"/><svg className="ambient-lines" viewBox="0 0 1200 800" preserveAspectRatio="none"><path d="M-80 180C220 30 330 340 610 190S980 0 1290 210"/><path d="M-100 610C160 430 410 760 720 540s390-120 600-10"/></svg><div className="moment-constellation">{Array.from({length:8},(_,i)=><span key={i} className={`moment-node moment-node-${i+1}`}/>) }<i className="moment-link link-one"/><i className="moment-link link-two"/><i className="moment-link link-three"/></div><div className="ambient-icons">{ambientIcons.map((Icon,i)=><Icon key={i} className={`ambient-icon ambient-icon-${i+1}`}/>)}</div><div ref={glowRef} className="dashboard-cursor-glow"/></div>;
}
