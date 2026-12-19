"use client";
// Kahraman görseli: "kefalet bağı". Kutu SSR'da yer kaplar (CLS yok); içinde önce statik SVG durur.
// 3D sahne yalnız şu koşullarda, tarayıcı boşa çıkınca ayrı chunk olarak yüklenir:
// ekran > 640px, hareket azaltma kapalı, WebGL var. Ekran dışındayken çizim durur.
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useLedger } from "./txLog";

const BondScene = dynamic(() => import("./BondScene"), { ssr: false, loading: () => null });

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

export function HeroArt() {
  const box = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"static" | "3d">("static");
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const [compact, setCompact] = useState(false);
  const log = useLedger();
  // Kilitlenme tetikleyicisi: onaylanan son tx; tanıtım videosu için "kefalet:bond" olayı da aynı anı oynatır.
  const [demo, setDemo] = useState(0);
  const lockKey = `${log[0]?.hash ?? ""}:${demo}`;
  useEffect(() => {
    const on = () => setDemo((n) => n + 1);
    window.addEventListener("kefalet:bond", on);
    return () => window.removeEventListener("kefalet:bond", on);
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || window.innerWidth <= 640 || !hasWebGL()) return;
    // geniş ekranda sahne sağ boşlukta; daha darda başlığın üstünde yatay şerit
    const go = () => { setCompact(!window.matchMedia("(min-width: 1180px)").matches); setMode("3d"); };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(go, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(go, 400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el || mode !== "3d") return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, [mode]);

  return (
    <div ref={box} className="hero-art" aria-hidden>
      <BondMark className={`hero-art-layer transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`} />
      {mode === "3d" && (
        <div className={`hero-art-layer transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
          <BondScene active={active} lockKey={lockKey} lite={compact} compact={compact} onReady={() => setReady(true)} />
        </div>
      )}
    </div>
  );
}

/* Statik yedek: iki halka, biri ötekinin içinden geçer (üst geçiş ikinci kez çizilerek). */
function BondMark({ className }: { className?: string }) {
  return (
    <svg viewBox="44 16 152 108" className={className} preserveAspectRatio="xMinYMid meet">
      <defs>
        <linearGradient id="bm-steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f1f3f5" />
          <stop offset="0.45" stopColor="#9aa2ab" />
          <stop offset="1" stopColor="#4b525a" />
        </linearGradient>
        <linearGradient id="bm-dark" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8ec5ff" stopOpacity="0.9" />
          <stop offset="0.35" stopColor="#5a636d" />
          <stop offset="1" stopColor="#2a2f35" />
        </linearGradient>
        <clipPath id="bm-cross"><rect x="120" y="0" width="40" height="70" /></clipPath>
      </defs>
      <circle cx="98" cy="70" r="42" fill="none" stroke="url(#bm-steel)" strokeWidth="15" />
      <ellipse cx="142" cy="70" rx="42" ry="42" fill="none" stroke="url(#bm-dark)" strokeWidth="15" />
      <circle cx="98" cy="70" r="42" fill="none" stroke="url(#bm-steel)" strokeWidth="15" clipPath="url(#bm-cross)" />
    </svg>
  );
}
