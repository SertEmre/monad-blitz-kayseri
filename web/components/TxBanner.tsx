"use client";
import { txUrl } from "@/lib/chain";
import { short } from "@/lib/kefalet";
import { setTx, useTx, type TxState } from "@/lib/txStore";
import { ErrorNote } from "./ErrorNote";
import { useElapsed } from "./SpeedPanel";
import { average, useLedger, useRecordLedger, type LedgerEntry } from "./txLog";
import { MsRuler, msFmt } from "./ui";

export function TxBanner() {
  const s = useTx();
  useRecordLedger(s);
  const log = useLedger();
  const live = useElapsed(s.kind === "busy");
  if (s.kind === "idle") return null;
  // Ana sayfada geniş ekranda aynı bilgi kahraman panelde; makbuz orada CSS ile gizlenir (globals.css .tx-float).
  return <TxReceipt state={s} log={log} liveMs={live} onClose={() => setTx({ kind: "idle" })} className="tx-float" />;
}

export function TxReceipt({ state: s, log, liveMs = 0, onClose, className = "", floating = true }: {
  state: TxState; log: LedgerEntry[]; liveMs?: number; onClose?: () => void; className?: string; floating?: boolean;
}) {
  const edge = s.kind === "error" ? "border-default/40" : s.kind === "done" ? "border-accent/30" : "border-line-strong";
  const pos = floating
    ? "fixed inset-x-0 bottom-0 z-50 rounded-t-panel border-x-0 border-b-0 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-[380px] sm:rounded-panel sm:border-x sm:border-b"
    : "rounded-panel";
  return (
    <aside aria-label="İşlem makbuzu" className={`${pos} border bg-raised p-5 shadow-[0_12px_40px_rgb(0_0_0/0.45)] ${edge} ${className}`}>
      <div role="status" aria-live="polite" className="max-h-[40vh] overflow-y-auto overscroll-contain sm:max-h-none">
        {s.kind === "busy" && (
          <>
            <Head tone="text-text-2" title="Onay bekleniyor" label={s.label} />
            <Figure ms={liveMs} tone="text-text" />
            <MsRuler ms={liveMs} live className="mt-3" />
            {s.note && <p className="mt-3 text-small text-pending">{s.note}</p>}
          </>
        )}
        {s.kind === "done" && (
          <>
            <Head tone="text-paid" title="Onaylandı" label={s.label} />
            <Figure ms={s.ms} tone="text-accent" />
            <MsRuler ms={s.ms} className="mt-3" />
            <a className="mt-4 inline-flex items-baseline gap-2 text-small text-text-2 underline decoration-line-strong underline-offset-4 hover:text-text" href={txUrl(s.hash)} target="_blank" rel="noreferrer">
              MonadVision’da gör <span className="hex text-text-3">{short(s.hash)}</span>
            </a>
          </>
        )}
        {s.kind === "error" && (
          <>
            <Head tone="text-default" title="İşlem gerçekleşmedi" label={s.label} />
            <ErrorNote raw={s.message} role="status" className="mt-2 text-body text-text" />
            <p className="mt-2 text-small text-text-3">Bakiyen ve ağ uygunsa aynı işlemi tekrar deneyebilirsin.</p>
          </>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="num text-cap text-text-3">{log.length ? `${log.length} işlem, ort. ${msFmt.format(average(log))} ms` : "ilk işlem"}</span>
        {s.kind !== "busy" && onClose && <button className="btn-quiet min-h-9 px-3 py-1" onClick={onClose}>Kapat</button>}
      </div>
    </aside>
  );
}

function Head({ tone, title, label }: { tone: string; title: string; label: string }) {
  return (
    <div>
      <p className={`text-small font-medium ${tone}`}>{title}</p>
      <p className="text-lead text-text">{label}</p>
    </div>
  );
}

function Figure({ ms, tone }: { ms: number; tone: string }) {
  return (
    <p className={`ms-figure mt-3 flex items-baseline text-figure ${tone}`}>
      {msFmt.format(ms)}<span className="ml-2 text-lead font-normal tracking-normal text-text-3">ms</span>
    </p>
  );
}
