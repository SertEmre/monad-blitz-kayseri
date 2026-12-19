"use client";
// İşlem anı: her tx'te ekranın altında net ama tam ekran olmayan bir kart.
// Bekliyor → canlı sayaç; Onaylandı → tik + ms sayarak gelir + 1 sn cetveli; Hata → kısa Türkçe mesaj.
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { txUrl } from "@/lib/chain";
import { short } from "@/lib/kefalet";
import { setTx, useTx, type TxState } from "@/lib/txStore";
import { ErrorNote } from "./ErrorNote";
import { CountUp, T } from "./motion";
import { average, useLedger, useRecordLedger, type LedgerEntry } from "./txLog";
import { MsRuler, msFmt } from "./ui";

/* Canlı sayaç: burner'da imzadan, MetaMask'ta ağa gönderimden makbuza (onay penceresi sayılmaz). */
export function useElapsed(running: boolean) {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t0 = performance.now();
    const id = setInterval(() => setMs(Math.round(performance.now() - t0)), 50);
    return () => { clearInterval(id); setMs(0); };
  }, [running]);
  return ms;
}

const AUTO_CLOSE_MS = 9000;
// ms'nin neyi ölçtüğü, dürüst etiket.
export const MS_LABEL = { burner: "imzadan makbuza · hızlı deneme cüzdanı", metamask: "ağa gönderimden makbuza · MetaMask onayı hariç" } as const;

export function TxToast() {
  const s = useTx();
  useRecordLedger(s);
  const log = useLedger();
  const live = useElapsed(s.kind === "busy" && s.phase !== "wallet");
  const doneHash = s.kind === "done" ? s.hash : "";
  // Onaylanan işlem kartı birkaç saniye sonra kendiliğinden kapanır; ms başlıktaki hapta kalır.
  useEffect(() => {
    if (!doneHash) return;
    const t = setTimeout(() => setTx({ kind: "idle" }), AUTO_CLOSE_MS);
    return () => clearTimeout(t);
  }, [doneHash]);

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex justify-center sm:inset-x-auto sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {s.kind !== "idle" && (
          <motion.div
            key="tx"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, transition: T.fast }}
            transition={T.sheet}
            className="pointer-events-auto w-full sm:w-[380px]"
          >
            <TxMoment state={s} log={log} liveMs={live} onClose={() => setTx({ kind: "idle" })} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function TxMoment({ state: s, log, liveMs = 0, onClose }: { state: TxState; log: LedgerEntry[]; liveMs?: number; onClose?: () => void }) {
  return (
    <aside aria-label="İşlem durumu" className="rounded-panel border border-line-strong bg-raised p-5 shadow-[0_16px_48px_rgb(0_0_0/0.5)]">
      <div role="status" aria-live="polite">
        {s.kind === "busy" && s.phase === "wallet" && (
          <>
            <Head icon={<Spinner />} title="MetaMask" label={s.label} />
            <p className="mt-4 text-body text-text">{s.note ?? "MetaMask'ta işlemi onayla"}</p>
            <p className="mt-2 text-small text-text-3">Süre, işlem ağa gönderildiği an başlar; onay penceresinde geçen süre sayılmaz.</p>
          </>
        )}
        {s.kind === "busy" && s.phase !== "wallet" && (
          <>
            <Head icon={<Spinner />} title="Onay bekleniyor" label={s.label} />
            <Figure>{msFmt.format(liveMs)}</Figure>
            <MsRuler ms={liveMs} live className="mt-4" />
            {s.note && <p className="mt-3 text-small text-pending">{s.note}</p>}
          </>
        )}
        {s.kind === "done" && (
          <>
            <Head icon={<Tick />} title="Onaylandı" tone="text-paid" label={s.label} />
            <Figure tone="text-accent"><CountUp key={s.hash} to={s.ms} format={(n) => msFmt.format(n)} /></Figure>
            {s.mode && <p className="mt-1 text-cap text-text-3">{MS_LABEL[s.mode]}</p>}
            <MsRuler ms={s.ms} className="mt-4" />
            <a className="link mt-4 inline-flex min-h-6 items-baseline gap-2 text-small" href={txUrl(s.hash)} target="_blank" rel="noreferrer">
              MonadVision’da gör <span className="hex text-text-3">{short(s.hash)}</span>
            </a>
          </>
        )}
        {s.kind === "error" && (
          <>
            <Head icon={<Cross />} title="İşlem gerçekleşmedi" tone="text-default" label={s.label} />
            <ErrorNote raw={s.message} role="status" className="mt-3 text-body text-text" />
            <p className="mt-2 text-small text-text-3">Bakiyen ve ağ uygunsa aynı işlemi tekrar deneyebilirsin.</p>
          </>
        )}
      </div>
      <div className="mt-4 flex min-h-9 items-center justify-between gap-3 border-t border-line pt-3">
        <span className="num text-cap text-text-3">{log.length ? `Bu oturumda ${log.length} işlem, ort. ${msFmt.format(average(log))} ms` : "Bu oturumdaki ilk işlem"}</span>
        {s.kind !== "busy" && onClose && <button className="btn-quiet min-h-9 px-3 py-1" onClick={onClose}>Kapat</button>}
      </div>
    </aside>
  );
}

function Head({ icon, title, label, tone = "text-text-2" }: { icon: React.ReactNode; title: string; label: string; tone?: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-overlay">{icon}</span>
      <div className="min-w-0">
        <p className={`text-small font-medium ${tone}`}>{title}</p>
        <p className="truncate text-body text-text">{label}</p>
      </div>
    </div>
  );
}

function Figure({ children, tone = "text-text" }: { children: React.ReactNode; tone?: string }) {
  return (
    <p className={`ms-figure mt-4 flex items-baseline text-figure ${tone}`}>
      {children}<span className="ml-2 font-sans text-lead font-normal tracking-normal text-text-3">ms</span>
    </p>
  );
}

// Onay tiki: daire ölçeklenir, tik çizilir (~300 ms).
function Tick() {
  return (
    <motion.svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden className="text-paid"
      initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={T.pill}>
      <motion.path d="M4 9.5 7.5 13 14 5.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, delay: 0.08, ease: "easeOut" }} />
    </motion.svg>
  );
}

function Cross() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className="text-default">
      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function Spinner() {
  return (
    <motion.svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className="text-text-2"
      animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}>
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" />
      <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </motion.svg>
  );
}
