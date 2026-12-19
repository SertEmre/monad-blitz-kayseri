"use client";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { ensureSlotKey, regenSlotKey, setSlot, slotAddress, useAccount, useSlot, type Slot } from "@/lib/account";
import { publicClient } from "@/lib/chain";
import { mon, short } from "@/lib/kefalet";
import { useTx } from "@/lib/txStore";
import { T } from "./motion";

export const ROLE_LABEL: Record<Slot, string> = { borclu: "Borçlu", kefil: "Kefil" };
const TABS: { slot: Slot; label: string }[] = [
  { slot: "borclu", label: "Borçlu olarak" },
  { slot: "kefil", label: "Kefil olarak" },
];

export type SlotInfo = {
  slot: Slot | null; busy: boolean; warn: boolean; dismissWarn: () => void;
  addr: Partial<Record<Slot, string>>; bal: Partial<Record<Slot, bigint>>;
};

// İki yuvanın (borçlu / kefil) adresi ve bakiyesi; 15 sn'de bir ve her tx durum değişiminde okunur.
// enabled=false (MetaMask modu): burner bakiyeleri okunmaz.
export function useSlotInfo(enabled = true): SlotInfo {
  const slot = useSlot();
  const acc = useAccount();
  const tx = useTx();
  const [bal, setBal] = useState<Partial<Record<Slot, bigint>>>({});
  const [addr, setAddr] = useState<Partial<Record<Slot, string>>>({});
  const [warn, setWarn] = useState(false);
  const busy = tx.kind === "busy";

  useEffect(() => {
    if (!slot || !enabled) return;
    ensureSlotKey(slot);
    let dead = false;
    const load = async () => {
      let a = { borclu: slotAddress("borclu"), kefil: slotAddress("kefil") };
      // Aynı adres borçlu ve kefil olamaz (SelfGuarantee): kefil yuvasını yeniden üret.
      if (a.borclu && a.kefil && a.borclu.toLowerCase() === a.kefil.toLowerCase()) {
        regenSlotKey("kefil");
        a = { ...a, kefil: slotAddress("kefil") };
        setWarn(true);
      }
      if (!dead) setAddr({ borclu: a.borclu ?? undefined, kefil: a.kefil ?? undefined });
      for (const s of ["borclu", "kefil"] as Slot[]) {
        const x = a[s];
        if (!x) continue;
        try {
          const b = await publicClient.getBalance({ address: x });
          if (!dead) setBal((p) => ({ ...p, [s]: b }));
        } catch { /* sonraki turda tekrar */ }
      }
    };
    load();
    const t = setInterval(load, 15_000);
    return () => { dead = true; clearInterval(t); };
  }, [slot, acc?.address, tx.kind, enabled]);

  return { slot, busy, warn, dismissWarn: () => setWarn(false), addr, bal };
}

export function pickSlot(s: Slot, current: Slot | null, busy: boolean) {
  if (s !== current && !busy) setSlot(s);
}

/* Rol değiştirici: iki hesap kartı, seçili olanın arkasında kayan yüzey (paylaşılan layout). */
export function RoleSwitchView({ slot, addr, bal, busy, onPick }: {
  slot: Slot | null; addr: Partial<Record<Slot, string>>; bal: Partial<Record<Slot, bigint>>; busy: boolean; onPick: (s: Slot) => void;
}) {
  if (!slot) return null;
  return (
    <div role="tablist" aria-label="Hesap değiştir" className="grid grid-cols-2 gap-1 rounded-card border border-line bg-bg p-1"
      onKeyDown={(e) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        const to: Slot = e.key === "Home" ? "borclu" : e.key === "End" ? "kefil" : slot === "borclu" ? "kefil" : "borclu";
        onPick(to);
        document.getElementById(`rol-${to}`)?.focus();
      }}>
      {TABS.map((t) => {
        const on = slot === t.slot;
        return (
          <button
            key={t.slot}
            id={`rol-${t.slot}`}
            role="tab"
            tabIndex={on ? 0 : -1}
            aria-selected={on}
            disabled={busy && !on}
            title={busy && !on ? "İşlem sürerken hesap değiştirilemez" : undefined}
            onClick={() => onPick(t.slot)}
            className={`relative min-h-16 rounded-[10px] px-3 py-2 text-left transition-colors duration-150 disabled:opacity-40 ${on ? "text-text" : "text-text-2 hover:text-text"}`}
          >
            {on && <motion.span layoutId="role-pill" transition={T.pill} className="absolute inset-0 rounded-[10px] border border-line-strong bg-raised" aria-hidden />}
            <span className="relative block text-body font-medium leading-tight">{t.label}</span>
            <span className="hex relative mt-1 block truncate text-cap text-text-3">{addr[t.slot] ? short(addr[t.slot]!) : "–"}</span>
            <span className="num relative block truncate text-cap text-text-2">{bal[t.slot] !== undefined ? `${mon(bal[t.slot]!)} MON` : "–"}</span>
          </button>
        );
      })}
    </div>
  );
}
