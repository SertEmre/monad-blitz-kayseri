"use client";
import { useEffect, useState } from "react";
import { txUrl } from "@/lib/chain";
import { short } from "@/lib/kefalet";
import { setTx, useTx } from "@/lib/txStore";

import { ErrorNote } from "./ErrorNote";

type Entry = { label: string; ms: number; hash: string };

function Elapsed() {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    const t0 = performance.now();
    const id = setInterval(() => setMs(Math.round(performance.now() - t0)), 50);
    return () => clearInterval(id);
  }, []);
  return <span className="num text-4xl font-semibold tabular-nums">{ms}<span className="ml-1 text-lg font-normal text-muted">ms</span></span>;
}

export function TxBanner() {
  const s = useTx();
  const [log, setLog] = useState<Entry[]>([]);
  if (s.kind === "done" && !log.some((x) => x.hash === s.hash)) {
    setLog([{ label: s.label, ms: s.ms, hash: s.hash }, ...log].slice(0, 8));
  }
  if (s.kind === "idle" && log.length === 0) return null;

  const border = s.kind === "error" ? "border-stamp" : s.kind === "done" ? "border-seal" : "border-ink";
  const avg = log.length ? Math.round(log.reduce((a, b) => a + b.ms, 0) / log.length) : 0;

  return (
    <aside
      aria-label="İşlem makbuzu"
      className={`fixed inset-x-0 bottom-0 z-50 border-t-4 bg-card p-4 shadow-[0_-8px_24px_rgba(27,36,32,0.12)] sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-[380px] sm:rounded-md sm:border-4 ${border}`}
    >
      <div role="status" aria-live="polite" className="max-h-[40vh] overflow-y-auto sm:max-h-none">
        {s.kind === "busy" && (
          <div>
            <div className="flex items-end justify-between gap-3">
              <div><div className="text-sm text-muted">Gönderiliyor</div><div className="display text-lg">{s.label}</div></div>
              <Elapsed />
            </div>
            <div className="relative mt-3 h-1.5 overflow-hidden rounded-sm bg-rule sweep" aria-hidden />
            {s.note && <p className="mt-2 text-sm font-medium text-gold">{s.note}</p>}
          </div>
        )}
        {s.kind === "done" && (
          <div>
            <div className="flex items-end justify-between gap-3">
              <div><div className="text-sm font-medium text-seal">Onaylandı</div><div className="display text-lg">{s.label}</div></div>
              <div className="num text-5xl font-semibold leading-none text-seal">{s.ms}<span className="ml-1 text-xl font-normal text-muted">ms</span></div>
            </div>
            <p className="mt-1 text-xs text-muted">imzadan makbuza, blokta onaylanana kadar</p>
            <a className="mt-2 inline-block text-sm font-medium text-seal underline underline-offset-2" href={txUrl(s.hash)} target="_blank" rel="noreferrer">
              MonadVision’da gör · <span className="num">{short(s.hash)}</span>
            </a>
          </div>
        )}
        {s.kind === "error" && (
          <div>
            <div className="text-sm font-medium text-stamp">İşlem gerçekleşmedi</div>
            <div className="display text-lg">{s.label}</div>
            <ErrorNote raw={s.message} role="status" className="mt-1 text-sm" />
            <p className="mt-1 text-xs text-muted">Bakiyen ve ağ durumu uygunsa aynı işlemi tekrar deneyebilirsin.</p>
          </div>
        )}
        {s.kind === "idle" && <div className="text-sm text-muted">Bekleyen işlem yok.</div>}
      </div>

      {log.length > 0 && (
        <details className="mt-3 border-t border-rule pt-2" open={s.kind === "idle"}>
          <summary className="cursor-pointer text-sm font-medium">
            İşlem defteri · {log.length} işlem · ortalama <span className="num">{avg} ms</span>
          </summary>
          <ul className="mt-2 space-y-1.5 text-sm">
            {log.map((e) => (
              <li key={e.hash} className="flex items-baseline justify-between gap-2">
                <a className="min-w-0 truncate underline underline-offset-2" href={txUrl(e.hash)} target="_blank" rel="noreferrer">{e.label}</a>
                <span className="num shrink-0 font-semibold text-seal">{e.ms} ms</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {s.kind !== "busy" && s.kind !== "idle" && (
        <button className="btn-quiet mt-3" onClick={() => setTx({ kind: "idle" })}>Kapat</button>
      )}
    </aside>
  );
}
