import { useSyncExternalStore } from "react";

export type TxState =
  | { kind: "idle" }
  | { kind: "busy"; label: string; note?: string }
  | { kind: "done"; label: string; ms: number; hash: string }
  | { kind: "error"; label: string; message: string };

let state: TxState = { kind: "idle" };
const ls = new Set<() => void>();
export const setTx = (s: TxState) => { state = s; ls.forEach((l) => l()); };
export const useTx = () =>
  useSyncExternalStore((cb) => { ls.add(cb); return () => { ls.delete(cb); }; }, () => state, () => state);
