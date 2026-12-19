"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { parseEther } from "viem";
import { useAccount } from "@/lib/account";
import { addrUrl } from "@/lib/chain";
import { dur, KEFALET_ADDRESS, loadLoan, mon, nowSec, S, same, short, ZERO, type Loan, type Profile } from "@/lib/kefalet";
import { sendKefalet } from "@/lib/tx";
import { usePoll } from "@/lib/usePoll";
import { ErrorNote } from "./ErrorNote";
import { AccountCard } from "./AccountCard";
import { Steps } from "./Steps";
import { Installments, Skeleton, StatusTag } from "./ui";

type Fn = "fundLoan" | "cancelRequest" | "payInstallment" | "repayAll" | "reportDefault" | "withdraw";
type Act = (label: string, fn: Fn, args: unknown[], value?: bigint) => void;

// Gaz payı: tutar + küçük tampon yoksa uyar ve kilitle.
const GAS_BUFFER = parseEther("0.01");
const dateFmt = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function LoanView({ id }: { id: number }) {
  const acc = useAccount();
  const { data, error, errorCode, refresh } = usePoll(
    acc && KEFALET_ADDRESS ? () => loadLoan(id, acc.address) : null,
    acc && KEFALET_ADDRESS ? `${id}:${acc.address}` : "",
  );
  const [, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const [busy, setBusy] = useState(false);

  if (!KEFALET_ADDRESS) return <p className="note note-warn">Kontrat adresi ayarlanmadı.</p>;
  if (errorCode === "unknown-loan" && !data) return (
    <div className="space-y-4">
      <p role="alert" className="note note-warn">Böyle bir kredi yok.</p>
      <Link href="/" className="btn-quiet inline-flex">Ana sayfaya dön</Link>
    </div>
  );
  if (!data || !acc) return (
    <div className="space-y-4">
      <Skeleton className="h-40" />
      {error && <ErrorNote raw={error} short="Okunuyor… ağ yoğun olabilir, birazdan tekrar denenecek." className="note note-warn" />}
    </div>
  );

  const act: Act = async (label, fn, args, value = 0n) => {
    setBusy(true);
    await sendKefalet(acc, label, fn, args, value);
    setBusy(false);
    refresh();
  };

  return (
    <LoanDetailView
      id={id} loan={data.loan} profile={data.profile} me={acc.address} now={nowSec(data.clock)} nextDue={data.nextDue}
      due={data.due} defaultable={data.defaultable} pending={data.pending} balance={data.balance} busy={busy} onAct={act}
      aside={<AccountCard balance={data.balance} />}
    />
  );
}

export function LoanDetailView({ id, loan: l, profile: p, me, now, nextDue, due, defaultable, pending, balance, busy, onAct, aside }: {
  id: number; loan: Loan; profile: Profile; me: string; now: number; nextDue: number; due: bigint; defaultable: boolean;
  pending: bigint; balance: bigint; busy: boolean; onAct: Act; aside?: React.ReactNode;
}) {
  const isBorrower = same(l.borrower, me);
  const bid = BigInt(id);
  const canFund = l.status === S.Requested && !isBorrower && (same(l.designated, ZERO) || same(l.designated, me));
  const remaining = l.totalDue - l.repaid;
  const left = nextDue - now;
  const interval = Number(l.interval);
  const fundedAt = Number(l.fundedAt);
  const lowFund = balance < l.principal + GAS_BUFFER;
  const lowPay = balance < due + GAS_BUFFER;
  const lowRepayAll = balance < remaining + GAS_BUFFER;
  const step: 1 | 2 | 3 = l.status === S.Requested ? 2 : l.status === S.Cancelled ? 1 : 3;
  const outcome = l.status === S.Repaid ? "repaid" : l.status === S.Defaulted ? "defaulted" : l.status === S.Cancelled ? "cancelled" : undefined;
  const guarantor = same(l.guarantor, ZERO)
    ? (same(l.designated, ZERO) ? "henüz yok" : `bekleniyor: ${short(l.designated)}`)
    : `${short(l.guarantor)}${same(l.guarantor, me) ? " (sen)" : ""}`;

  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(400px,480px)]">
      <div className="min-w-0 space-y-8">
        <Link href="/" className="inline-flex min-h-9 items-center gap-2 text-small text-text-2 hover:text-text">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Tüm krediler
        </Link>

        <section aria-labelledby="kredi-baslik" className="space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 id="kredi-baslik" className="text-body font-medium text-text-2">Kredi <span className="num">#{id}</span></h1>
              <p className="num mt-2 text-[clamp(44px,5vw,64px)] font-medium leading-none tracking-[-0.03em] text-text">
                {mon(l.principal)}<span className="ml-3 text-title font-normal tracking-normal text-text-3">MON</span>
              </p>
            </div>
            <StatusTag status={l.status} />
          </div>
          <Steps current={step} outcome={outcome} />
        </section>

        <div className="grid gap-4 xl:grid-cols-2">
          <section className="panel p-6" aria-labelledby="kosullar">
            <h2 id="kosullar" className="text-small font-medium text-text-2">Koşullar</h2>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-small">
              <Kv k="Borçlu" v={<a className="hex underline decoration-line-strong underline-offset-4 hover:decoration-text-2" href={addrUrl(l.borrower)} target="_blank" rel="noreferrer">{short(l.borrower)}{isBorrower && " (sen)"}</a>} />
              <Kv k="Kefil" v={<span className="hex">{guarantor}</span>} />
              <Kv k="Teminat (%15)" v={`${mon(l.collateral)} MON`} />
              <Kv k="Prim" v={`%${l.premiumBps / 100}  ${mon(l.premium)} MON`} />
              <Kv k="Toplam borç" v={`${mon(l.totalDue)} MON`} />
              <Kv k="Ödenen" v={`${mon(l.repaid)} MON`} />
            </dl>
            <div className="mt-5 border-t border-line pt-4">
              <Installments paid={l.paidCount} total={l.installments} on={l.status !== S.Requested && l.status !== S.Cancelled} bad={l.status === S.Defaulted} />
            </div>
          </section>

          <section className={`panel p-6 ${p.defaultedCount > 0 ? "border-default/40" : ""}`} aria-labelledby="sicil">
            <h2 id="sicil" className="text-small font-medium text-text-2">Borçlunun sicili</h2>
            <dl className="mt-4 grid grid-cols-3 gap-4">
              <Stat k="İtibar" v={String(p.rep)} big />
              <Stat k="Temerrüt" v={String(p.defaultedCount)} tone={p.defaultedCount > 0 ? "text-default" : "text-text"} />
              <Stat k="Farklı kefil" v={String(p.uniqueGuarantors)} />
            </dl>
            <p className="mt-5 border-t border-line pt-4 text-small text-text-3">{p.repaidCount} kredi ödedi, toplam {mon(p.borrowedTotal)} MON borçlandı. Sicil zincirde, silinmez.</p>
          </section>
        </div>

        {l.status === S.Active && (
          <section className="panel p-6" aria-labelledby="takvim">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="takvim" className="text-small font-medium text-text-2">Taksit takvimi</h2>
              <p className={`text-body ${left < 0 ? "font-medium text-default" : "text-text"}`}>
                {left >= 0
                  ? <>Sıradaki taksite <span className="num">{dur(left)}</span> var, <span className="num">{mon(due)} MON</span></>
                  : <>Vade <span className="num">{dur(left)}</span> önce geçti{defaultable ? ", temerrüt bildirilebilir" : ", ek süre işliyor"}</>}
              </p>
            </div>
            <ol className="mt-4 divide-y divide-line text-small">
              {Array.from({ length: l.installments }, (_, i) => {
                const at = fundedAt + (i + 1) * interval;
                const paid = i < l.paidCount;
                const next = i === l.paidCount;
                return (
                  <li key={i} className="grid grid-cols-[88px_1fr_auto] items-center gap-4 py-2.5">
                    <span className="num text-text-3">{i + 1}. taksit</span>
                    <span className={`inline-flex items-center gap-2 ${paid ? "text-paid" : next ? (left < 0 ? "text-default" : "text-pending") : "text-text-3"}`}>
                      <span className={`size-1.5 rounded-full ${paid ? "bg-paid" : next ? (left < 0 ? "bg-default" : "bg-pending") : "bg-line-strong"}`} aria-hidden />
                      {paid ? "Ödendi" : next ? (left < 0 ? "Gecikti" : "Sıradaki") : "Bekliyor"}
                    </span>
                    <span className="num text-text-3">{paid ? "" : dateFmt.format(new Date(at * 1000))}</span>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        <section className="flex flex-wrap gap-3" aria-busy={busy} aria-label="İşlemler">
          {canFund && <button className="btn" disabled={busy || lowFund} onClick={() => onAct("Kefil oldun", "fundLoan", [bid], l.principal)}>{busy ? "Gönderiliyor…" : `Kefil ol ve parayı ver (${mon(l.principal)} MON)`}</button>}
          {isBorrower && l.status === S.Requested && <button className="btn-quiet" disabled={busy} onClick={() => onAct("Talep iptali", "cancelRequest", [bid])}>Talebi iptal et</button>}
          {l.status === S.Active && isBorrower && (
            <>
              <button className="btn" disabled={busy || lowPay} onClick={() => onAct("Taksit ödemesi", "payInstallment", [bid], due)}>{busy ? "Gönderiliyor…" : `Taksiti öde (${mon(due)} MON)`}</button>
              <button className="btn-quiet min-h-11" disabled={busy || lowRepayAll} onClick={() => onAct("Tüm borç ödemesi", "repayAll", [bid], remaining)}>Tümünü öde ({mon(remaining)} MON)</button>
            </>
          )}
          {l.status === S.Active && defaultable && <button className="btn-danger" disabled={busy} onClick={() => onAct("Temerrüt bildirimi", "reportDefault", [bid])}>Temerrüt bildir</button>}
          {pending > 0n && <button className="btn-quiet min-h-11" disabled={busy} onClick={() => onAct("Çekim", "withdraw", [])}>Bekleyen {mon(pending)} MON’u çek</button>}
        </section>
        {canFund && lowFund && <p role="alert" className="note note-warn">Bakiyen yetersiz: kefil olmak için {mon(l.principal)} MON + gaz payı (0.01 MON) gerekli, bakiyen {mon(balance)} MON.</p>}
        {l.status === S.Active && isBorrower && lowPay && <p role="alert" className="note note-warn">Bakiyen bu taksite yetmiyor ({mon(due)} MON + gaz payı 0.01 MON gerekli).</p>}
        {l.status === S.Requested && !canFund && !isBorrower && <p className="text-small text-text-3">Bu talep başka bir kefile ayrılmış.</p>}
        {l.status === S.Repaid && <p className="note note-ok">Ödendi. Teminat borçluya döndü, itibar güncellendi.</p>}
        {l.status === S.Defaulted && <p className="note note-bad">Temerrüde düştü. Teminat kefile geçti, borçlunun sicili kalıcı olarak işaretlendi.</p>}
      </div>
      {aside && <div className="min-w-0 lg:sticky lg:top-6 lg:self-start">{aside}</div>}
    </div>
  );
}

const Kv = ({ k, v }: { k: string; v: React.ReactNode }) => (<><dt className="text-text-3">{k}</dt><dd className="num text-right text-text">{v}</dd></>);
const Stat = ({ k, v, big, tone = "text-text" }: { k: string; v: string; big?: boolean; tone?: string }) => (
  <div className="min-w-0">
    <dt className="text-small text-text-3">{k}</dt>
    <dd className={`num mt-1 ${big ? "text-head" : "text-title"} font-medium ${tone}`}>{v}</dd>
  </div>
);
