import { BaseError, ContractFunctionRevertedError } from "viem";
import { useCallback, useEffect, useRef, useState } from "react";

function isUnknownLoan(e: unknown): boolean {
  if (e instanceof BaseError) {
    const r = e.walk((x) => x instanceof ContractFunctionRevertedError);
    if (r instanceof ContractFunctionRevertedError && r.data?.errorName === "UnknownLoan") return true;
  }
  return /UnknownLoan/.test(String((e as Error)?.message ?? e));
}

// 4 sn'de bir okur (public RPC limiti); refresh() tx sonrası anında okutur.
export function usePoll<T>(load: (() => Promise<T>) | null, key: string, ms = 4000) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  // "unknown-loan": kontrat UnknownLoan ile döndü → bileşen "Böyle bir kredi yok" gösterebilir.
  const [errorCode, setErrorCode] = useState<"unknown-loan" | null>(null);
  const fnRef = useRef(load);
  const tick = useRef<() => void>(() => {});
  useEffect(() => { fnRef.current = load; });

  useEffect(() => {
    if (!key) return;
    let dead = false;
    let timer: ReturnType<typeof setTimeout>;
    const run = async () => {
      clearTimeout(timer);
      try {
        const d = await fnRef.current?.();
        if (!dead && d !== undefined) { setData(d); setError(null); setErrorCode(null); }
      } catch (e) {
        if (!dead) {
          const unknown = isUnknownLoan(e);
          setErrorCode(unknown ? "unknown-loan" : null);
          setError(unknown ? "Böyle bir kredi yok." : (e as Error).message?.slice(0, 160) ?? "Okunamadı");
        }
      }
      if (!dead) timer = setTimeout(run, ms);
    };
    tick.current = run;
    run();
    return () => { dead = true; clearTimeout(timer); };
  }, [key, ms]);

  const refresh = useCallback(() => tick.current(), []);
  return { data, error, errorCode, refresh };
}
