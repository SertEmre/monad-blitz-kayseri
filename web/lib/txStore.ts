import { useSyncExternalStore } from "react";

export type TxState =
  | { kind: "idle" }
  // phase "wallet": MetaMask onayı bekleniyor (sayaç durur; süre ağa gönderimde başlar)
  | { kind: "busy"; label: string; note?: string; phase?: "wallet" }
  // mode: ms'nin neyi ölçtüğü — burner: imzadan makbuza · metamask: ağa gönderimden makbuza
  | { kind: "done"; label: string; ms: number; hash: string; mode?: "burner" | "metamask" }
  | { kind: "error"; label: string; message: string };

let state: TxState = { kind: "idle" };
const ls = new Set<() => void>();
export const setTx = (s: TxState) => { state = s; ls.forEach((l) => l()); };
export const useTx = () =>
  useSyncExternalStore((cb) => { ls.add(cb); return () => { ls.delete(cb); }; }, () => state, () => state);
