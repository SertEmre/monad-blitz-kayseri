"use client";
import { useMemo, useState } from "react";
import { isAddress, parseEther, type Address } from "viem";
import type { PrivateKeyAccount } from "viem/accounts";
import { loadQuote, mon, ZERO } from "@/lib/kefalet";
import { sendKefalet } from "@/lib/tx";
import { usePoll } from "@/lib/usePoll";

// Gaz payı: teminat + bu tampon bakiyede yoksa uyar ve kilitle.
const GAS_BUFFER = parseEther("0.01");
const MAX_INSTALLMENTS = 12; // Kefalet.MAX_INSTALLMENTS

const INTERVALS = [
  { v: 60n, t: "60 saniye (deneme)" },
  { v: 86400n, t: "1 gün" },
  { v: 604800n, t: "1 hafta" },
];

export type Quote = { collateral: bigint; premiumBps: number; installment: bigint; totalDue: bigint; fee: bigint };

export function RequestForm({ acc, balance, onDone }: { acc: PrivateKeyAccount; balance?: bigint; onDone: () => void }) {
  const [amount, setAmount] = useState("0.5");
  const [nText, setNText] = useState("3");
  const [interval, setIv] = useState(60n);
  const [who, setWho] = useState("");
  const [busy, setBusy] = useState(false);

  const principal = useMemo(() => {
    try { const p = parseEther(amount.replace(",", ".")); return p > 0n ? p : null; } catch { return null; }
  }, [amount]);
  const n = /^\d+$/.test(nText) ? Number(nText) : 0;
  const nOk = Number.isInteger(n) && n >= 1 && n <= MAX_INSTALLMENTS;
  const whoOk = who.trim() === "" || isAddress(who.trim());

  const quoteKey = principal && nOk ? `${acc.address}:${principal}:${n}:${interval}` : "";
  const { data: polled, error } = usePoll(
    quoteKey ? () => loadQuote(acc.address, principal!, n).then((q) => ({ key: quoteKey, q })) : null,
    quoteKey,
    8000,
  );
  // Eski girdiye ait quote (veya hata sonrası kalan) asla kullanılmaz.
  const q = polled && polled.key === quoteKey ? polled.q : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!principal || !q || !whoOk || !nOk || lowBal) return;
    setBusy(true);
    const designated = (who.trim() || ZERO) as Address;
    const r = await sendKefalet(acc, "Kredi talebi", "requestLoan", [principal, n, interval, designated], q.collateral);
    setBusy(false);
    if (r) onDone();
  }

  const lowBal = !!q && balance !== undefined && balance < q.collateral + GAS_BUFFER;
  return (
    <RequestFormView
      amount={amount} setAmount={setAmount} nText={nText} setNText={setNText} interval={interval} setIv={setIv} who={who} setWho={setWho}
      principal={principal} nOk={nOk} whoOk={whoOk} q={q} quoteError={!!error} busy={busy} lowBal={lowBal} onSubmit={submit}
    />
  );
}

export function RequestFormView(p: {
  amount: string; setAmount: (v: string) => void; nText: string; setNText: (v: string) => void;
  interval: bigint; setIv: (v: bigint) => void; who: string; setWho: (v: string) => void;
  principal: bigint | null; nOk: boolean; whoOk: boolean; q: Quote | null; quoteError: boolean;
  busy: boolean; lowBal: boolean; onSubmit: (e: React.FormEvent) => void;
}) {
  const { principal, nOk, whoOk, q, busy, lowBal } = p;
  return (
    <form id="talep" onSubmit={p.onSubmit} className="panel scroll-mt-6 overflow-hidden" aria-busy={busy}>
      <div className="grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="p-6 sm:p-8">
          <h2 className="text-title text-text">Kredi iste</h2>
          <p className="mt-1 max-w-[52ch] text-body text-text-2">Tanıdığın biri kefil olup parayı verir. Sen %15 teminat koyarsın, düzgün ödersen geri alırsın.</p>

          <fieldset disabled={busy} className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5">
            <Field label="Tutar" hint="MON" error={!principal ? "Geçerli bir tutar yaz." : ""}>
              <input className="field num" name="amount" inputMode="decimal" autoComplete="off" value={p.amount} onChange={(e) => p.setAmount(e.target.value)} aria-invalid={!principal} />
            </Field>
            <Field label="Taksit sayısı" hint={`1–${MAX_INSTALLMENTS}`} error={!nOk ? `1 ile ${MAX_INSTALLMENTS} arasında tam sayı yaz.` : ""}>
              <input className="field num" name="installments" type="number" step={1} min={1} max={MAX_INSTALLMENTS} inputMode="numeric" autoComplete="off" value={p.nText}
                onChange={(e) => p.setNText(e.target.value)} onKeyDown={(e) => { if ([".", ",", "-", "+", "e", "E"].includes(e.key)) e.preventDefault(); }} aria-invalid={!nOk} />
            </Field>
            <Field label="Taksit aralığı" className="col-span-2">
              <select className="field" name="interval" value={String(p.interval)} onChange={(e) => p.setIv(BigInt(e.target.value))}>
                {INTERVALS.map((i) => <option key={i.v} value={String(i.v)}>{i.t}</option>)}
              </select>
            </Field>
            <Field label="Kefil adresi" hint="boşsa herkese açık talep" className="col-span-2" error={!whoOk ? "Geçerli bir adres değil." : ""}>
              <input className="field hex text-small" name="guarantor" placeholder="0x…" autoComplete="off" spellCheck={false} value={p.who} onChange={(e) => p.setWho(e.target.value)} aria-invalid={!whoOk} />
            </Field>
          </fieldset>
        </div>

        <div className="flex flex-col border-t border-line bg-bg/40 p-6 sm:p-8 lg:border-l lg:border-t-0">
          <h3 className="text-small font-medium text-text-2">Önizleme</h3>
          {q && principal ? (
            <>
              <p className="mt-3 text-small text-text-3">Eline geçecek</p>
              <p className="num mt-1 text-head font-medium text-text">{mon(principal - q.fee)}<span className="ml-2 text-body text-text-3">MON</span></p>
              <dl className="mt-5 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 border-t border-line pt-4 text-small">
                <Row k="Koyacağın teminat" v={`${mon(q.collateral)} MON`} />
                <Row k="Prim (itibarına göre)" v={`%${q.premiumBps / 100}`} />
                <Row k="Her taksit" v={`≈ ${mon(q.installment)} MON`} />
                <Row k="Toplam geri ödeme" v={`${mon(q.totalDue)} MON`} />
                <Row k="Protokol komisyonu" v={`${mon(q.fee)} MON`} />
              </dl>
            </>
          ) : (
            <p className="mt-3 text-small text-text-3" aria-live="polite">
              {principal && nOk ? (p.quoteError ? "Önizleme okunamadı (ağ yoğun olabilir), birazdan tekrar denenecek." : "Önizleme hesaplanıyor…") : "Önizleme için geçerli bir tutar ve taksit sayısı yaz."}
            </p>
          )}
          <div className="mt-auto pt-6">
            {lowBal && <p role="alert" className="note note-warn mb-3">Bakiyen yetmiyor ({q && mon(q.collateral)} MON teminat + 0.01 MON gaz payı gerekli). Önce test MON yükle.</p>}
            <button className="btn w-full" disabled={busy || !q || !principal || !nOk || !whoOk || lowBal}>
              {busy ? "İmzalanıyor, gönderiliyor…" : !q && principal && nOk ? "Önizleme bekleniyor" : "Talebi aç ve teminatı kilitle"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

function Field({ label, hint, error, className = "", children }: { label: string; hint?: string; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-2 flex items-baseline justify-between gap-2 text-small">
        <span className="font-medium text-text">{label}</span>
        {hint && <span className="text-text-3">{hint}</span>}
      </span>
      {children}
      {error && <span className="mt-1.5 block text-small text-default">{error}</span>}
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (<><dt className="text-text-3">{k}</dt><dd className="num text-right text-text">{v}</dd></>);
}
