"use client";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { isAddress, parseEther, type Address } from "viem";
import type { PrivateKeyAccount } from "viem/accounts";
import { loadQuote, mon, short, ZERO } from "@/lib/kefalet";
import { sendKefalet } from "@/lib/tx";
import { useTx } from "@/lib/txStore";
import { usePoll } from "@/lib/usePoll";
import { T } from "./motion";

// Gaz payı: teminat + bu tampon bakiyede yoksa uyar ve kilitle.
const GAS_BUFFER = parseEther("0.01");
const MAX_INSTALLMENTS = 12; // Kefalet.MAX_INSTALLMENTS

const INTERVALS = [
  { v: 60n, t: "60 sn", hint: "deneme" },
  { v: 86400n, t: "1 gün", hint: "" },
  { v: 604800n, t: "1 hafta", hint: "" },
];
const PRESETS = ["0.1", "0.5", "1", "2"];
const STEPS = ["Tutar", "Taksit", "Kefil", "Onay"] as const;
const ARM_MS = 600; // adım geçiş animasyonundan biraz uzun

export type Quote = { collateral: bigint; premiumBps: number; installment: bigint; totalDue: bigint; fee: bigint };

export function RequestForm({ acc, balance, onDone }: { acc: PrivateKeyAccount; balance?: bigint; onDone: () => void }) {
  const [amount, setAmount] = useState("0.5");
  const [nText, setNText] = useState("3");
  const [interval, setIv] = useState(60n);
  const [who, setWho] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  // Bekleyen tx (bu formdan ya da başka yerden) varken gönderim kilitli; sekme değişip form yeniden kurulsa da geçerli.
  const txBusy = useTx().kind === "busy";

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
    if (!principal || !q || !whoOk || !nOk || lowBal || busy || txBusy) return;
    setBusy(true);
    const designated = (who.trim() || ZERO) as Address;
    const r = await sendKefalet(acc, "Kredi talebi", "requestLoan", [principal, n, interval, designated], q.collateral);
    setBusy(false);
    if (r) { setStep(0); onDone(); }
  }

  const lowBal = !!q && balance !== undefined && balance < q.collateral + GAS_BUFFER;
  return (
    <RequestFormView
      amount={amount} setAmount={setAmount} nText={nText} setNText={setNText} interval={interval} setIv={setIv} who={who} setWho={setWho}
      principal={principal} nOk={nOk} whoOk={whoOk} q={q} quoteError={!!error} busy={busy || txBusy} lowBal={lowBal} onSubmit={submit}
      step={step} setStep={setStep}
    />
  );
}

export function RequestFormView(p: {
  amount: string; setAmount: (v: string) => void; nText: string; setNText: (v: string) => void;
  interval: bigint; setIv: (v: bigint) => void; who: string; setWho: (v: string) => void;
  principal: bigint | null; nOk: boolean; whoOk: boolean; q: Quote | null; quoteError: boolean;
  busy: boolean; lowBal: boolean; onSubmit: (e: React.FormEvent) => void;
  step: number; setStep: (n: number) => void;
}) {
  const { principal, nOk, whoOk, q, busy, lowBal, step } = p;
  const [dir, setDir] = useState(1);
  // Onay adımına girişten sonra kısa süre gönderim kapalı: hızlı çift tık özet görülmeden requestLoan göndermesin.
  const [armed, setArmed] = useState(true);
  const armTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [mode, setMode] = useState<"open" | "named">(p.who.trim() ? "named" : "open");
  const stepOk = [!!principal, nOk, whoOk && (mode === "open" || p.who.trim() !== ""), !!q && !lowBal][step];
  const go = (to: number) => {
    setDir(to > step ? 1 : -1);
    clearTimeout(armTimer.current);
    if (to === STEPS.length - 1) { setArmed(false); armTimer.current = setTimeout(() => setArmed(true), ARM_MS); }
    p.setStep(to);
  };
  const last = step === STEPS.length - 1;
  const n = Number(p.nText);
  const iv = INTERVALS.find((i) => i.v === p.interval)?.t ?? "";

  return (
    <form
      id="talep"
      onSubmit={(e) => { if (!last) { e.preventDefault(); if (stepOk) go(step + 1); return; } if (!armed || busy) { e.preventDefault(); return; } p.onSubmit(e); }}
      className="panel overflow-hidden"
      aria-busy={busy}
    >
      {/* adım göstergesi: gerçek bir sıra olduğu için numaralı */}
      <ol className="grid grid-cols-4 gap-2 px-6 pt-6 sm:px-8" aria-label="Talep adımları">
        {STEPS.map((t, i) => (
          <li key={t} aria-current={i === step ? "step" : undefined}>
            <button type="button" disabled={i > step || busy} onClick={() => go(i)} className="group block w-full min-h-11 text-left disabled:cursor-default">
              <span className="block h-0.5 overflow-hidden rounded-full bg-line-strong">
                <motion.span className="block h-full origin-left bg-text" initial={false} animate={{ scaleX: i <= step ? 1 : 0 }} transition={T.base} />
              </span>
              <span className={`mt-2 block text-small transition-colors duration-150 ${i === step ? "font-medium text-text" : i < step ? "text-text-2 group-hover:text-text" : "text-text-3"}`}>
                {t}{i < step && <span className="sr-only"> (tamamlandı, düzenlemek için seç)</span>}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <fieldset disabled={busy} className="relative min-h-[232px] px-6 pb-6 pt-6 sm:px-8">
        <legend className="sr-only">{STEPS[step]}</legend>
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={step}
            custom={dir}
            variants={{ in: (d: number) => ({ opacity: 0, x: 16 * d }), on: { opacity: 1, x: 0 }, out: (d: number) => ({ opacity: 0, x: -12 * d }) }}
            initial="in" animate="on" exit="out" transition={T.base}
          >
            {step === 0 && (
              <div>
                <label htmlFor="amount" className="text-body text-text-2">Ne kadar lazım?</label>
                <div className="amount-wrap mt-3 flex items-baseline gap-3 pb-2" data-invalid={!principal}>
                  <input id="amount" className="amount-input num" name="amount" inputMode="decimal" autoComplete="off" value={p.amount}
                    onChange={(e) => p.setAmount(e.target.value)} aria-invalid={!principal} aria-describedby="amount-hint" />
                  <span className="shrink-0 text-title text-text-3">MON</span>
                </div>
                <p id="amount-hint" className={`mt-2 min-h-5 text-small ${principal ? "text-text-3" : "text-default"}`}>
                  {principal ? "Parayı kefilin verir, komisyon düşülerek eline geçer." : "Geçerli bir tutar yaz."}
                </p>
                <div className="mt-5 grid grid-cols-4 gap-2 sm:flex" role="group" aria-label="Hazır tutarlar">
                  {PRESETS.map((v) => (
                    <button key={v} type="button" onClick={() => p.setAmount(v)} aria-pressed={p.amount === v}
                      className={`num min-h-11 rounded-full border px-2 text-small sm:px-4 transition-colors duration-150 ${p.amount === v ? "border-text-3 bg-raised text-text" : "border-line-strong text-text-2 hover:bg-raised hover:text-text"}`}>
                      {v.replace(".", ",")} MON
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-7">
                <div>
                  <label htmlFor="installments" className="text-body text-text-2">Kaç taksitte ödersin?</label>
                  <div className="mt-3 flex items-center gap-3">
                    <button type="button" className="btn-soft size-12 px-0 text-lead" aria-label="Bir taksit azalt" disabled={!nOk || n <= 1} onClick={() => p.setNText(String(n - 1))}>−</button>
                    <input id="installments" className="field no-spin num h-12 w-24 text-center text-title" name="installments" type="number" step={1} min={1} max={MAX_INSTALLMENTS} inputMode="numeric" autoComplete="off" value={p.nText}
                      onChange={(e) => p.setNText(e.target.value)} onKeyDown={(e) => { if ([".", ",", "-", "+", "e", "E"].includes(e.key)) e.preventDefault(); }} aria-invalid={!nOk} aria-describedby="n-hint" />
                    <button type="button" className="btn-soft size-12 px-0 text-lead" aria-label="Bir taksit artır" disabled={!nOk || n >= MAX_INSTALLMENTS} onClick={() => p.setNText(String(n + 1))}>+</button>
                  </div>
                  <p id="n-hint" className={`mt-2 min-h-5 text-small ${nOk ? "text-text-3" : "text-default"}`}>{nOk ? `1 ile ${MAX_INSTALLMENTS} arası` : `1 ile ${MAX_INSTALLMENTS} arasında tam sayı yaz.`}</p>
                </div>
                <div>
                  <p id="iv-label" className="text-body text-text-2">Taksit aralığı</p>
                  <div role="radiogroup" aria-labelledby="iv-label" className="mt-3 grid grid-cols-3 gap-1 rounded-card border border-line bg-bg p-1">
                    {INTERVALS.map((i) => {
                      const on = p.interval === i.v;
                      return (
                        <button key={String(i.v)} type="button" role="radio" aria-checked={on} onClick={() => p.setIv(i.v)}
                          className={`relative min-h-11 rounded-[10px] px-2 text-small transition-colors duration-150 ${on ? "text-text" : "text-text-2 hover:text-text"}`}>
                          {on && <motion.span layoutId="iv-pill" transition={T.pill} className="absolute inset-0 rounded-[10px] border border-line-strong bg-raised" aria-hidden />}
                          <span className="relative">{i.t}{i.hint && <span className="ml-1 hidden text-text-3 sm:inline">{i.hint}</span>}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <p id="who-label" className="text-body text-text-2">Kefilin kim olsun?</p>
                <div role="radiogroup" aria-labelledby="who-label" className="mt-3 grid gap-2 sm:grid-cols-2">
                  {([["open", "Herkese açık", "Kefil bekleyenler listesinde görünür"], ["named", "Belirli bir kişi", "Yalnız onun adresi kefil olabilir"]] as const).map(([v, t, h]) => {
                    const on = mode === v;
                    return (
                      <button key={v} type="button" role="radio" aria-checked={on}
                        onClick={() => { setMode(v); if (v === "open") p.setWho(""); }}
                        className={`min-h-[72px] rounded-card border px-4 py-3 text-left transition-colors duration-150 ${on ? "border-text-3 bg-raised" : "border-line-strong hover:bg-raised"}`}>
                        <span className="flex items-center gap-2 text-body font-medium text-text">
                          <span className={`grid size-4 place-items-center rounded-full border ${on ? "border-text" : "border-text-3"}`} aria-hidden>
                            {on && <motion.span layoutId="who-dot" transition={T.pill} className="size-2 rounded-full bg-text" />}
                          </span>
                          {t}
                        </span>
                        <span className="mt-1 block pl-6 text-small text-text-3">{h}</span>
                      </button>
                    );
                  })}
                </div>
                <AnimatePresence initial={false}>
                  {mode === "named" && (
                    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={T.base} className="mt-4">
                      <label htmlFor="guarantor" className="mb-2 block text-small font-medium text-text">Kefil adresi</label>
                      <input id="guarantor" className="field hex" name="guarantor" placeholder="0x…" autoComplete="off" spellCheck={false} value={p.who}
                        onChange={(e) => p.setWho(e.target.value)} aria-invalid={!whoOk} aria-describedby="who-hint" />
                      <p id="who-hint" className={`mt-1.5 min-h-5 text-small ${whoOk ? "text-text-3" : "text-default"}`}>{whoOk ? "Kefil hesabının adresini yapıştır." : "Geçerli bir adres değil."}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {step === 3 && (
              <div>
                <p className="text-body text-text-2">Eline geçecek</p>
                {q && principal ? (
                  <>
                    <p className="num mt-2 text-[clamp(40px,6vw,56px)] font-medium leading-none tracking-[-0.03em] text-text">
                      {mon(principal - q.fee)}<span className="ml-3 text-title font-normal tracking-normal text-text-3">MON</span>
                    </p>
                    <dl className="mt-6 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2.5 border-t border-line pt-5 text-body">
                      <Row k="Koyacağın teminat" v={`${mon(q.collateral)} MON`} strong />
                      <Row k="Taksitler" v={`${n} × ≈ ${mon(q.installment)} MON, ${iv} arayla`} />
                      <Row k="Toplam geri ödeme" v={`${mon(q.totalDue)} MON`} />
                      <Row k="Prim (itibarına göre)" v={`%${q.premiumBps / 100}`} />
                      <Row k="Protokol komisyonu" v={`${mon(q.fee)} MON`} />
                      <Row k="Kefil" v={p.who.trim() ? short(p.who.trim()) : "Herkese açık"} />
                    </dl>
                    {lowBal && <p role="alert" className="note note-warn mt-5">Bakiyen yetmiyor ({mon(q.collateral)} MON teminat + 0.01 MON gaz payı gerekli). Önce test MON yükle.</p>}
                  </>
                ) : (
                  <p className="mt-3 text-body text-text-3" aria-live="polite">
                    {p.quoteError ? "Önizleme okunamadı (ağ yoğun olabilir), birazdan tekrar denenecek." : "Önizleme hesaplanıyor…"}
                  </p>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-bg/40 px-6 py-4 sm:px-8">
        <p className="num min-w-0 flex-1 truncate text-small text-text-3" aria-live="polite">
          {last ? "Onaylarsan teminatın kontratta kilitlenir." : <Summary principal={principal} nOk={nOk} n={n} q={q} quoteError={p.quoteError} />}
        </p>
        <div className="flex gap-2">
          {step > 0 && <button type="button" className="btn-quiet min-h-11" disabled={busy} onClick={() => go(step - 1)}>Geri</button>}
          {last
            ? <button key="gonder" className="btn" disabled={!armed || busy || !q || !principal || !nOk || !whoOk || lowBal}>
                {busy ? "İmzalanıyor, gönderiliyor…" : !q ? "Önizleme bekleniyor" : "Talebi aç ve teminatı kilitle"}
              </button>
            : <button key="devam" className="btn" disabled={!stepOk}>Devam</button>}
        </div>
      </div>
    </form>
  );
}

// Canlı önizleme: tek satır.
function Summary({ principal, nOk, n, q, quoteError }: { principal: bigint | null; nOk: boolean; n: number; q: Quote | null; quoteError: boolean }) {
  if (!principal || !nOk) return <>Önizleme için geçerli bir tutar ve taksit sayısı yaz.</>;
  if (!q) return <>{quoteError ? "Önizleme okunamadı, tekrar denenecek." : "Önizleme hesaplanıyor…"}</>;
  return <>{mon(principal)} MON · {n} × ≈ {mon(q.installment)} · teminat {mon(q.collateral)} MON</>;
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (<><dt className="text-text-3">{k}</dt><dd className={`num text-right ${strong ? "font-medium text-text" : "text-text"}`}>{v}</dd></>);
}
