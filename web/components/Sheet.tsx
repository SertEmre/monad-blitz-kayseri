"use client";
// Çekmece: masaüstünde sağdan, mobilde alttan yay ile gelir. Esc ve arka plan tıklaması kapatır, odak geri döner.
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { T } from "./motion";

const mq = "(min-width: 640px)";
const useWide = () => useSyncExternalStore(
  (cb) => { const m = matchMedia(mq); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
  () => matchMedia(mq).matches,
  () => true,
);

export function Sheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: React.ReactNode }) {
  const wide = useWide();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const back = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { onClose(); return; }
      // odak tuzağı: Tab çekmece içinde döner
      if (e.key !== "Tab" || !panel.current) return;
      const f = Array.from(panel.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select, textarea, summary, [tabindex]:not([tabindex="-1"])'))
        .filter((x) => x.offsetParent !== null);
      if (!f.length) { e.preventDefault(); return; }
      const first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === panel.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (a === last || !panel.current.contains(a))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(() => panel.current?.focus());
    return () => { document.removeEventListener("keydown", onKey); back?.focus?.(); };
  }, [open, onClose]);

  const from = wide ? { x: 32, opacity: 0 } : { y: "100%", opacity: 1 };
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40">
          <motion.div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={T.base} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            initial={from}
            animate={{ x: 0, y: 0, opacity: 1 }}
            exit={{ ...from, transition: T.fast }}
            transition={T.sheet}
            className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto overscroll-contain rounded-t-panel border-t border-line-strong bg-surface outline-none sm:inset-y-2 sm:left-auto sm:right-2 sm:max-h-none sm:w-[420px] sm:rounded-panel sm:border"
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
