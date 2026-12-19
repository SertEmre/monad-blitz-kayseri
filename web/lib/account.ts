import { useMemo, useSyncExternalStore } from "react";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import type { Hex } from "viem";
import type { PrivateKeyAccount } from "viem/accounts";

// Uygulama içi (burner) cüzdan. Anahtarlar yalnız bu tarayıcının localStorage'ında.
// İki yuva: "borclu" (eski anahtar AYNEN korunur) ve "kefil". Aktif yuva ayrı anahtarda.
export type Slot = "borclu" | "kefil";
const KEYS: Record<Slot, string> = { borclu: "kefalet.pk", kefil: "kefalet.pk.kefil" };
const SLOT_KEY = "kefalet.slot";
const EVT = "kefalet:account";
const listeners = new Set<() => void>();
const emit = () => { listeners.forEach((l) => l()); window.dispatchEvent(new Event(EVT)); };

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
export const getSlot = (): Slot => (localStorage.getItem(SLOT_KEY) === "kefil" ? "kefil" : "borclu");
const readSlot = (s: Slot) => localStorage.getItem(KEYS[s]);
const read = () => readSlot(getSlot());

export function ensureSlotKey(slot: Slot): Hex {
  let pk = readSlot(slot) as Hex | null;
  if (!pk) {
    pk = generatePrivateKey();
    localStorage.setItem(KEYS[slot], pk);
  }
  return pk;
}

export function ensureKey(): Hex {
  const had = !!read();
  const pk = ensureSlotKey(getSlot());
  if (!had) emit();
  return pk;
}

export function regenSlotKey(slot: Slot): Hex {
  const pk = generatePrivateKey();
  localStorage.setItem(KEYS[slot], pk);
  emit();
  return pk;
}

export function setSlot(slot: Slot) {
  ensureSlotKey(slot);
  localStorage.setItem(SLOT_KEY, slot);
  emit();
}

export const slotAddress = (slot: Slot) => {
  const pk = readSlot(slot);
  return pk ? privateKeyToAccount(pk as Hex).address : null;
};

export const useSlot = (): Slot | null => useSyncExternalStore(subscribe, getSlot, () => null);

export function importKey(raw: string): boolean {
  const pk = (raw.trim().startsWith("0x") ? raw.trim() : `0x${raw.trim()}`) as Hex;
  try {
    privateKeyToAccount(pk);
  } catch {
    return false;
  }
  localStorage.setItem(KEYS[getSlot()], pk);
  emit();
  return true;
}

export const exportKey = () => read();

export function useAccount(): PrivateKeyAccount | null {
  const pk = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => (pk ? privateKeyToAccount(pk as Hex) : null), [pk]);
}
