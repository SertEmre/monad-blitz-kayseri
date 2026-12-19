"use client";
// İşlem defteri: onaylanan tx'lerin ms kaydı. Sayfa değişse de kalır (modül düzeyi depo).
import { useEffect, useSyncExternalStore } from "react";
import type { TxState } from "@/lib/txStore";

export type LedgerEntry = { label: string; ms: number; hash: string };

let entries: LedgerEntry[] = [];
const subs = new Set<() => void>();
const EMPTY: LedgerEntry[] = [];

function push(e: LedgerEntry) {
  if (entries.some((x) => x.hash === e.hash)) return;
  entries = [e, ...entries].slice(0, 8);
  subs.forEach((f) => f());
}

export const useLedger = () =>
  useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => entries, () => EMPTY);

// Yalnız tek bir yerde (TxBanner, layout'ta hep monte) çağrılır.
export function useRecordLedger(s: TxState) {
  const hash = s.kind === "done" ? s.hash : "";
  const label = s.kind === "done" ? s.label : "";
  const ms = s.kind === "done" ? s.ms : 0;
  useEffect(() => { if (hash) push({ label, ms, hash }); }, [hash, label, ms]);
}

export const average = (log: LedgerEntry[]) => (log.length ? Math.round(log.reduce((a, b) => a + b.ms, 0) / log.length) : 0);
