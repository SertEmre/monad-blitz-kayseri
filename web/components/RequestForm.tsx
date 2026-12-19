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

export function RequestForm({ acc, balance, onDone }: { acc: PrivateKeyAccount; balance?: bigint; onDone: () => void }) {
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

  const lowBal = !!q && balance !== undefined && balance < q.collateral;
  return (
    <form onSubmit={submit} className="sheet sheet-pad" aria-busy={busy}>
      <h2 className="text-xl">1 · Kredi iste</h2>
      <p className="mt-1 max-w-[60ch] text-sm text-muted">Tanıdığın biri kefil olup parayı verir. Sen %15 teminat koyarsın, düzgün ödersen geri alırsın.</p>
      <fieldset disabled={busy} className="mt-4 grid grid-cols-2 gap-4">
        <label className="text-sm font-medium">Tutar (MON)
          <input className="field num mt-1" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} aria-invalid={!principal} />
          {!principal && <span className="block text-xs font-normal text-stamp">Geçerli bir tutar yaz.</span>}
        </label>
        <label className="text-sm font-medium">Taksit sayısı
          <input className="field num mt-1" type="number" min={1} max={12} value={n} onChange={(e) => setN(Math.min(12, Math.max(1, Number(e.target.value) || 1)))} />
        </label>
        <label className="col-span-2 text-sm font-medium sm:col-span-1">Taksit aralığı
          <select className="field mt-1" value={String(interval)} onChange={(e) => setIv(BigInt(e.target.value))}>
            {INTERVALS.map((i) => <option key={i.v} value={String(i.v)}>{i.t}</option>)}
          </select>
        </label>
        <label className="col-span-2 text-sm font-medium sm:col-span-1">Kefil adresi <span className="font-normal text-muted">(boşsa herkese açık)</span>
          <input className="field num mt-1 text-xs" placeholder="0x…" value={who} onChange={(e) => setWho(e.target.value)} aria-invalid={!whoOk} />
          {!whoOk && <span className="block text-xs font-normal text-stamp">Geçerli bir adres değil.</span>}
        </label>
      </fieldset>

      <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-rule pt-3 text-sm">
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
          <div className="col-span-2 text-muted">{error ? "Önizleme okunamadı (ağ yoğun olabilir), birazdan tekrar denenecek." : principal ? "Hesaplanıyor…" : "Önizleme için geçerli bir tutar yaz."}</div>
        )}
      </dl>
      {lowBal && <p role="alert" className="mt-3 text-sm font-medium text-stamp">Bakiyen teminata yetmiyor ({q && mon(q.collateral)} MON gerekli). Önce test MON yükle.</p>}
      <button className="btn mt-4 w-full sm:w-auto" disabled={busy || !q || !principal || !whoOk || lowBal}>
        {busy ? "İmzalanıyor, gönderiliyor…" : "Talebi aç ve teminatı kilitle"}
      </button>
    </form>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (<><dt className="text-muted">{k}</dt><dd className={`num text-right ${strong ? "font-semibold text-seal" : ""}`}>{v}</dd></>);
}
