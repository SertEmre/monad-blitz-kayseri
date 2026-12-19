"use client";
import { useEffect, useState } from "react";
import { txUrl } from "@/lib/chain";
import { short } from "@/lib/kefalet";
import { useTx, type TxState } from "@/lib/txStore";
import { ErrorNote } from "./ErrorNote";
import { average, useLedger, type LedgerEntry } from "./txLog";
import { MsRuler, msFmt } from "./ui";

/* Canlı sayaç: imzadan makbuza geçen süre. */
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

export function SpeedPanel() {
  const s = useTx();
  const log = useLedger();
  const live = useElapsed(s.kind === "busy");
  return <SpeedPanelView state={s} log={log} liveMs={live} />;
}

export function SpeedPanelView({ state: s, log, liveMs = 0 }: { state: TxState; log: LedgerEntry[]; liveMs?: number }) {
  const last = log[0];
  const shown = s.kind === "busy" ? liveMs : s.kind === "done" ? s.ms : last?.ms ?? null;
  const label = s.kind === "idle" ? last?.label : s.label;
  const hash = s.kind === "done" ? s.hash : s.kind === "idle" ? last?.hash : undefined;

  return (
    <section aria-label="İşlem onay süresi" data-speed-hero className="panel flex flex-col p-6 sm:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-body font-medium text-text-2">
          {s.kind === "busy" ? "Onay bekleniyor" : s.kind === "error" ? "İşlem gerçekleşmedi" : "Son işlemin onay süresi"}
        </h2>
        <span className="text-small text-text-3">imzadan makbuza</span>
      </div>

      <div role="status" aria-live="polite" className="mt-6">
        {s.kind === "error" ? (
          <div className="min-h-[120px]">
            <p className="text-title text-text">{s.label}</p>
            <ErrorNote raw={s.message} role="status" className="mt-2 text-body text-default" />
          </div>
        ) : (
          <>
            <p className={`ms-figure flex items-baseline text-[clamp(88px,9vw,148px)] ${shown === null ? "text-text-3" : s.kind === "busy" ? "text-text" : "text-accent"}`}>
              <span className={shown === null ? "opacity-30" : ""}>{shown === null ? "000" : msFmt.format(shown)}</span>
              <span className="ml-3 text-[0.28em] font-normal tracking-normal text-text-3">ms</span>
            </p>
            <p className="mt-4 min-h-6 text-body text-text-2">
              {shown === null
                ? "İlk işlemini gönderdiğinde onay süresi burada ölçülür"
                : <>{label}{hash && <> <a className="hex ml-2 text-small text-text-3 underline decoration-line-strong underline-offset-4 hover:text-text" href={txUrl(hash)} target="_blank" rel="noreferrer">{short(hash)} <span className="font-sans">MonadVision’da gör</span></a></>}</>}
            </p>
          </>
        )}
      </div>

      <MsRuler ms={s.kind === "error" ? null : shown} live={s.kind === "busy"} className="mt-8" />

      <div className="mt-8 border-t border-line pt-5">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-small font-medium text-text-2">İşlem defteri</h3>
          <span className="num text-small text-text-3">{log.length ? `${log.length} işlem, ort. ${msFmt.format(average(log))} ms` : "boş"}</span>
        </div>
        {log.length === 0 ? (
          <p className="mt-3 text-small text-text-3">Talep, kefalet, taksit ve temerrüt işlemleri sırayla burada listelenir.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {log.slice(0, 5).map((e) => (
              <li key={e.hash}>
                <a href={txUrl(e.hash)} target="_blank" rel="noreferrer" className="grid grid-cols-[minmax(0,1fr)_72px_64px] items-center gap-4 py-2.5 text-small hover:text-text">
                  <span className="truncate text-text-2">{e.label}</span>
                  <span className="h-1 rounded-full bg-line" aria-hidden>
                    <span className="block h-1 rounded-full bg-text-3" style={{ width: `${Math.min(e.ms, 1000) / 10}%` }} />
                  </span>
                  <span className="num text-right text-text">{msFmt.format(e.ms)} ms</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
