"use client";
import { useEffect, useState } from "react";
import { ensureSlotKey, regenSlotKey, setSlot, slotAddress, useAccount, useSlot, type Slot } from "@/lib/account";
import { publicClient } from "@/lib/chain";
import { mon, short } from "@/lib/kefalet";
import { useTx } from "@/lib/txStore";

const TABS: { slot: Slot; label: string }[] = [
  { slot: "borclu", label: "Borçlu olarak" },
  { slot: "kefil", label: "Kefil olarak" },
];

export function RoleSwitch() {
  const slot = useSlot();
  const acc = useAccount();
  const tx = useTx();
  const [bal, setBal] = useState<Partial<Record<Slot, bigint>>>({});
  const [addr, setAddr] = useState<Partial<Record<Slot, string>>>({});
  const [warn, setWarn] = useState(false);
  const busy = tx.kind === "busy";

  useEffect(() => {
    if (!slot) return;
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
  }, [slot, acc?.address, tx.kind]);

  if (!slot) return null;
  return (
    <>
    <div role="tablist" aria-label="Hesap değiştir" className="flex items-stretch gap-1 rounded-md border border-line p-0.5">
      {TABS.map((t) => {
        const on = slot === t.slot;
        return (
          <button
            key={t.slot}
            role="tab"
            aria-selected={on}
            disabled={busy && !on}
            title={busy && !on ? "İşlem sürerken hesap değiştirilemez" : undefined}
            onClick={() => !on && !busy && setSlot(t.slot)}
            className={`rounded px-2 py-1 text-left sm:px-2.5 text-small disabled:opacity-40 ${on ? "bg-line text-text" : "text-text-2 hover:text-text"}`}
          >
            <span className="block leading-tight">{t.label}</span>
            <span className="hex hidden text-cap text-text-3 min-[420px]:block">
              {addr[t.slot] ? short(addr[t.slot]!) : "–"}
              {bal[t.slot] !== undefined && <> · {mon(bal[t.slot]!)} MON</>}
            </span>
          </button>
        );
      })}
    </div>
    {warn && <p role="alert" className="note note-warn fixed left-3 right-3 top-16 z-20 sm:left-auto sm:max-w-sm" onClick={() => setWarn(false)}>Borçlu ve kefil adresi aynıydı; kefil hesabı yenilendi.</p>}
    </>
  );
}
