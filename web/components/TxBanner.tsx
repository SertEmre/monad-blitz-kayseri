"use client";
import { txUrl } from "@/lib/chain";
import { short } from "@/lib/kefalet";
import { setTx, useTx } from "@/lib/txStore";

export function TxBanner() {
  const s = useTx();
  if (s.kind === "idle") return null;
  const tone = s.kind === "error" ? "border-red-300 bg-red-50" : s.kind === "done" ? "border-emerald-300 bg-emerald-50" : "border-stone-300 bg-white";
  return (
    <div role="status" aria-live="polite" className={`fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-xl border p-3 text-sm shadow-lg ${tone}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {s.kind === "busy" && (
            <>
              <b>{s.label}</b> — imzalanıp gönderiliyor…
              {s.note && <div className="text-amber-800">{s.note}</div>}
            </>
          )}
          {s.kind === "done" && (
            <>
              <b>{s.label}</b> — makbuz: <span className="font-mono font-semibold">{s.ms} ms</span>{" "}
              <span className="text-stone-500">(imzadan makbuza, bloğa girdi)</span>
              <div>
                <a className="underline" href={txUrl(s.hash)} target="_blank" rel="noreferrer">
                  MonadVision’da gör · <span className="font-mono">{short(s.hash)}</span>
                </a>
              </div>
            </>
          )}
          {s.kind === "error" && (
            <>
              <b>{s.label}</b> olmadı. <span className="text-red-800">{s.message}</span>
            </>
          )}
        </div>
        {s.kind !== "busy" && (
          <button className="shrink-0 text-stone-500 underline" onClick={() => setTx({ kind: "idle" })}>
            Kapat
          </button>
        )}
      </div>
    </div>
  );
}
