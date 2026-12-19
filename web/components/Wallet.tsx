"use client";
// Cüzdan kaynağı arayüzü: MetaMask bağlan / ağ geçişi / mod seçici. Burner yolu RoleSwitch'te aynen durur.
import { useEffect, useState } from "react";
import type { Address } from "viem";
import { monadTestnet, publicClient } from "@/lib/chain";
import { useTx } from "@/lib/txStore";
import { connectMetaMask, setMode, switchToMonad, useWallet, type WalletMode, type WalletState } from "@/lib/wallet";
import { pickSlot, RoleSwitchView, type SlotInfo } from "./RoleSwitch";
import { Empty } from "./ui";

const MODES: { id: WalletMode; label: string; hint: string }[] = [
  { id: "metamask", label: "MetaMask", hint: "Gerçek hesap, test MON" },
  { id: "burner", label: "Hızlı deneme", hint: "Tarayıcı içi iki hesap" },
];

export const wrongChain = (w: WalletState | null) => !!w && w.mode === "metamask" && !!w.address && w.chainId !== null && w.chainId !== monadTestnet.id;

// Bağlı MetaMask hesabının bakiyesi: 15 sn'de bir ve her tx durum değişiminde.
export function useBalance(address?: Address) {
  const tx = useTx().kind;
  const [bal, setBal] = useState<{ a: string; v: bigint } | null>(null);
  useEffect(() => {
    if (!address) return;
    let dead = false;
    const load = () => publicClient.getBalance({ address }).then((v) => { if (!dead) setBal({ a: address, v }); }).catch(() => {});
    load();
    const t = setInterval(load, 15_000);
    return () => { dead = true; clearInterval(t); };
  }, [address, tx]);
  return bal && address && bal.a === address ? bal.v : undefined;
}

export function ConnectButton({ className = "btn-soft" }: { className?: string }) {
  const w = useWallet();
  if (!w) return null;
  if (!w.available) return <button className={className} disabled>MetaMask bulunamadı</button>;
  if (wrongChain(w)) return <button className={className} onClick={switchToMonad}>Monad Testnet&apos;e geç</button>;
  return (
    <button className={className} disabled={w.connecting} aria-busy={w.connecting} onClick={connectMetaMask}>
      {w.connecting ? "MetaMask'ta onayla…" : "MetaMask'a bağlan"}
    </button>
  );
}

/* Ana sayfa / kredi sayfası: MetaMask modunda hesap bağlı değilken. */
export function ConnectPrompt() {
  return (
    <Empty title="MetaMask'a bağlan" action={<ConnectButton />}>
      Borçlu ya da kefil olarak işlem yapmak için MetaMask hesabını bağla. Ağ, Monad Testnet&apos;e kendiliğinden geçer.
    </Empty>
  );
}

/* Hesap çekmecesi: cüzdan kaynağı + rol. */
export function WalletSection({ w, info }: { w: WalletState; info: SlotInfo }) {
  const busy = useTx().kind === "busy";
  return (
    <section className="space-y-3" aria-label="Cüzdan">
      <div role="group" aria-label="Cüzdan kaynağı" className="grid grid-cols-2 gap-1 rounded-card border border-line bg-bg p-1">
        {MODES.map((m) => {
          const on = w.mode === m.id;
          const off = m.id === "metamask" && !w.available;
          return (
            <button key={m.id} aria-pressed={on} disabled={!on && (busy || off)}
              title={busy && !on ? "İşlem sürerken cüzdan değiştirilemez" : undefined}
              onClick={() => { if (!on) setMode(m.id); }}
              className={`min-h-14 rounded-[10px] border px-3 py-2 text-left transition-colors duration-150 disabled:opacity-40 ${on ? "border-line-strong bg-raised text-text" : "border-transparent text-text-2 hover:text-text"}`}>
              <span className="block text-body font-medium leading-tight">{m.label}</span>
              <span className="mt-1 block truncate text-cap text-text-3">{off ? "MetaMask bulunamadı" : m.hint}</span>
            </button>
          );
        })}
      </div>
      {w.mode === "metamask" ? (
        <>
          <p className="text-small text-text-2">Rolü değiştirmek için MetaMask&apos;ta hesabını değiştir. Borçlu ve kefil iki ayrı MetaMask hesabı olmalı; ikisine de test MON yükle.</p>
          {(!w.address || wrongChain(w)) && <ConnectButton />}
        </>
      ) : (
        <>
          <p className="text-small text-text-2">Demo için bu tarayıcıda iki hesap var. Borçlu talep açar, kefil parayı verir.</p>
          <RoleSwitchView slot={info.slot} addr={info.addr} bal={info.bal} busy={info.busy} onPick={(s) => pickSlot(s, info.slot, info.busy)} />
        </>
      )}
    </section>
  );
}
