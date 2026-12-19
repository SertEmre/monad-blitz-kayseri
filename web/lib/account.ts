import { useMemo, useSyncExternalStore } from "react";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import type { Hex } from "viem";
import type { PrivateKeyAccount } from "viem/accounts";

// Uygulama içi (burner) cüzdan. Anahtar yalnız bu tarayıcının localStorage'ında.
const KEY = "kefalet.pk";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
const read = () => localStorage.getItem(KEY);

export function ensureKey(): Hex {
  let pk = read() as Hex | null;
  if (!pk) {
    pk = generatePrivateKey();
    localStorage.setItem(KEY, pk);
    emit();
  }
  return pk;
}

export function importKey(raw: string): boolean {
  const pk = (raw.trim().startsWith("0x") ? raw.trim() : `0x${raw.trim()}`) as Hex;
  try {
    privateKeyToAccount(pk);
  } catch {
    return false;
  }
  localStorage.setItem(KEY, pk);
  emit();
  return true;
}

export const exportKey = () => read();

export function useAccount(): PrivateKeyAccount | null {
  const pk = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => (pk ? privateKeyToAccount(pk as Hex) : null), [pk]);
}
