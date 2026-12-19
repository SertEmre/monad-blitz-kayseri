"use client";
// Hareket dili: tek eğri, üç süre. prefers-reduced-motion açıksa MotionConfig transform/layout hareketini kapatır.
import { animate, MotionConfig, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

export const EASE = [0.2, 0, 0, 1] as const;
export const T = {
  fast: { duration: 0.15, ease: EASE },
  base: { duration: 0.22, ease: EASE },
  enter: { duration: 0.3, ease: EASE },
  // çekmece / sheet: hafif yay, sekmeden
  sheet: { type: "spring", stiffness: 420, damping: 40, mass: 0.9 },
  // sekme alt çizgisi / seçili hap
  pill: { type: "spring", stiffness: 500, damping: 38 },
} as const;

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={T.base}>{children}</MotionConfig>;
}

// Liste: kademeli giriş (50 ms aralık), yalnız ilk görünüşte.
export const listV = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
export const itemV = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: T.enter } };

/* Sayarak gelen sayı: 0'dan hedefe ~600 ms. Hareket azaltılmışsa doğrudan hedef. */
export function CountUp({ to, format, duration = 0.6 }: { to: number; format: (n: number) => string; duration?: number }) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  const from = useRef(0);
  useEffect(() => {
    if (reduce) { from.current = to; return; }
    const c = animate(from.current, to, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)) });
    from.current = to;
    return () => c.stop();
  }, [to, duration, reduce]);
  return <>{format(reduce ? to : v)}</>;
}
