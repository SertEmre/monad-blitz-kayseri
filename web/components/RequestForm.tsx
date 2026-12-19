"use client";
import { useMemo, useState } from "react";
import { isAddress, parseEther, type Address } from "viem";
import type { PrivateKeyAccount } from "viem/accounts";
import { loadQuote, mon, ZERO } from "@/lib/kefalet";
import { sendKefalet } from "@/lib/tx";
import { usePoll } from "@/lib/usePoll";

const INTERVALS = [
  { v: 60n, t: "60 saniye (deneme)" },
  { v: 86400n, t: "1 gün" },
  { v: 604800n, t: "1 hafta" },
];

export function RequestForm({ acc, onDone }: { acc: PrivateKeyAccount; onDone: () => void }) {
  const [amount, setAmount] = useState("0.5");
  const [n, setN] = useState(3);
  const [interval, setIv] = useState(60n);
  const [who, setWho] = useState("");
  const [busy, setBusy] = useState(false);

  const principal = useMemo(() => {
    try { const p = parseEther(amount.replace(",", ".")); return p > 0n ? p : null; } catch { return null; }
  }, [amount]);
  const whoOk = who.trim() === "" || isAddress(who.trim());

  const { data: q, error } = usePoll(
    principal ? () => loadQuote(acc.address, principal, n) : null,
    principal ? `${acc.address}:${principal}:${n}` : "",
    8000,
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!principal || !q || !whoOk) return;
    setBusy(true);
    const designated = (who.trim() || ZERO) as Address;
    const r = await sendKefalet(acc, "Kredi talebi", "requestLoan", [principal, n, interval, designated], q.collateral);
    setBusy(false);
    if (r) onDone();
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-stone-200 bg-white p-4">
      <h2 className="text-lg font-semibold">Kredi iste</h2>
      <p className="text-sm text-stone-500">Tanıdığın biri kefil olup parayı verir. Sen %15 teminat koyarsın, düzgün ödersen geri alırsın.</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="text-sm">Tutar (MON)
          <input className="field mt-1" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <label className="text-sm">Taksit sayısı
          <input className="field mt-1" type="number" min={1} max={12} value={n} onChange={(e) => setN(Math.min(12, Math.max(1, Number(e.target.value) || 1)))} />
        </label>
        <label className="col-span-2 text-sm">Taksit aralığı
          <select className="field mt-1" value={String(interval)} onChange={(e) => setIv(BigInt(e.target.value))}>
            {INTERVALS.map((i) => <option key={i.v} value={String(i.v)}>{i.t}</option>)}
          </select>
        </label>
        <label className="col-span-2 text-sm">Kefil adresi <span className="text-stone-400">(boşsa herkese açık)</span>
          <input className="field mt-1 font-mono text-xs" placeholder="0x…" value={who} onChange={(e) => setWho(e.target.value)} />
          {!whoOk && <span className="text-xs text-red-700">Geçerli bir adres değil.</span>}
        </label>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl bg-stone-50 p-3 text-sm">
        {q && principal ? (
          <>
            <Row k="Koyacağın teminat" v={`${mon(q.collateral)} MON`} />
            <Row k="Prim (itibarına göre)" v={`%${q.premiumBps / 100}`} />
            <Row k="Her taksit" v={`≈ ${mon(q.installment)} MON`} />
            <Row k="Toplam geri ödeme" v={`${mon(q.totalDue)} MON`} />
            <Row k="Protokol komisyonu" v={`${mon(q.fee)} MON`} />
            <Row k="Eline geçecek" v={`${mon(principal - q.fee)} MON`} strong />
          </>
        ) : (
          <div className="col-span-2 text-stone-500">{error ? "Önizleme okunamadı, birazdan tekrar denenecek." : principal ? "Hesaplanıyor…" : "Geçerli bir tutar yaz."}</div>
        )}
      </dl>
      <button className="btn mt-3 w-full" disabled={busy || !q || !principal || !whoOk}>
        {busy ? "Gönderiliyor…" : "Talebi aç"}
      </button>
    </form>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (<><dt className="text-stone-500">{k}</dt><dd className={`text-right ${strong ? "font-semibold" : ""}`}>{v}</dd></>);
}
