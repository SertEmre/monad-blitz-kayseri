"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { parseEther } from "viem";
import { addrUrl } from "@/lib/chain";
import { dur, KEFALET_ADDRESS, loadLoan, mon, nowSec, S, same, short, ZERO, type Loan, type Profile } from "@/lib/kefalet";
import { sendKefalet } from "@/lib/tx";
import { useTx } from "@/lib/txStore";
import { usePoll } from "@/lib/usePoll";
import { useSigner, useWallet } from "@/lib/wallet";
import { ErrorNote } from "./ErrorNote";
import { ConnectPrompt } from "./Wallet";
import { T } from "./motion";
import { Chevron, Skeleton, StatusTag } from "./ui";

type Fn = "fundLoan" | "cancelRequest" | "payInstallment" | "repayAll" | "reportDefault" | "withdraw";
type Act = (label: string, fn: Fn, args: unknown[], value?: bigint) => void;

// Gaz payı: tutar + küçük tampon yoksa uyar ve kilitle.
const GAS_BUFFER = parseEther("0.01");
const dateFmt = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function LoanView({ id }: { id: number }) {
  const acc = useSigner();
  const mmOff = useWallet()?.mode === "metamask" && !acc;
  const { data, error, errorCode, refresh } = usePoll(
    acc && KEFALET_ADDRESS ? () => loadLoan(id, acc.address) : null,
    acc && KEFALET_ADDRESS ? `${id}:${acc.address}` : "",
  );
  const [, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const [busy, setBusy] = useState(false);
  const txBusy = useTx().kind === "busy";

  if (!KEFALET_ADDRESS) return <Frame><p className="note note-warn">Kontrat adresi ayarlanmadı.</p></Frame>;
  if (mmOff) return <Frame><ConnectPrompt /></Frame>;
  if (errorCode === "unknown-loan" && !data) return (
    <Frame>
      <p role="alert" className="note note-warn">Böyle bir kredi yok.</p>
      <Link href="/" className="btn-quiet mt-4 inline-flex">Ana sayfaya dön</Link>
    </Frame>
  );
  if (!data || !acc) return (
    <Frame>
      <Skeleton className="h-64" />
      {error && <ErrorNote raw={error} short="Okunuyor… ağ yoğun olabilir, birazdan tekrar denenecek." className="note note-warn mt-4" />}
    </Frame>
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
      due={data.due} defaultable={data.defaultable} pending={data.pending} balance={data.balance} busy={busy || txBusy} onAct={act}
    />
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <BackLink />
      <div className="mt-6">{children}</div>
    </div>
  );
}

const BackLink = () => (
  <Link href="/?sekme=kredilerim" className="-ml-1 inline-flex min-h-11 items-center gap-1.5 text-small text-text-2 transition-colors duration-150 hover:text-text">
    <Chevron dir="left" />Kredilerim
  </Link>
);

// Durumun tek cümlelik özeti: kullanıcı ne olduğunu ve sıradakini bir bakışta görür.
function headline(l: Loan, isBorrower: boolean, isGuarantor: boolean, left: number, defaultable: boolean, due: bigint) {
  if (l.status === S.Requested) return isBorrower ? "Kefil bekleniyor. Biri parayı verdiğinde kredi başlar." : "Kefil bekliyor. Parayı verirsen taksitler sana akar.";
  if (l.status === S.Active) {
    if (left >= 0) return `Sıradaki taksite ${dur(left)} var, ${mon(due)} MON.`;
    return `Vade ${dur(left)} önce geçti${defaultable ? ", temerrüt bildirilebilir." : ", ek süre işliyor."}`;
  }
  if (l.status === S.Repaid) return "Ödendi. Teminat borçluya döndü, itibar güncellendi.";
  if (l.status === S.Defaulted) return isGuarantor ? "Temerrüde düştü. Teminat sana geçti, borçlunun sicili işaretlendi." : "Temerrüde düştü. Teminat kefile geçti, borçlunun sicili kalıcı olarak işaretlendi.";
  return "Talep iptal edildi, teminat iade edildi.";
}

export function LoanDetailView({ id, loan: l, profile: p, me, now, nextDue, due, defaultable, pending, balance, busy, onAct }: {
  id: number; loan: Loan; profile: Profile; me: string; now: number; nextDue: number; due: bigint; defaultable: boolean;
  pending: bigint; balance: bigint; busy: boolean; onAct: Act;
}) {
  const isBorrower = same(l.borrower, me);
  const isGuarantor = same(l.guarantor, me);
  const bid = BigInt(id);
  const canFund = l.status === S.Requested && !isBorrower && (same(l.designated, ZERO) || same(l.designated, me));
  const remaining = l.totalDue - l.repaid;
  const left = nextDue - now;
  const interval = Number(l.interval);
  const fundedAt = Number(l.fundedAt);
  const lowFund = balance < l.principal + GAS_BUFFER;
  const lowPay = balance < due + GAS_BUFFER;
  const lowRepayAll = balance < remaining + GAS_BUFFER;
  const started = l.status === S.Active || l.status === S.Repaid || l.status === S.Defaulted;
  const paidPct = l.totalDue > 0n ? Number((l.repaid * 1000n) / l.totalDue) / 10 : 0;
  const guarantor = same(l.guarantor, ZERO)
    ? (same(l.designated, ZERO) ? "henüz yok" : `bekleniyor: ${short(l.designated)}`)
    : `${short(l.guarantor)}${isGuarantor ? " (sen)" : ""}`;
  const late = l.status === S.Active && left < 0;
  // Birincil eylem tek: ekranda en fazla bir dolu buton. Diğerleri sessiz.
  const primary: "fund" | "pay" | "default" | "withdraw" | null =
    canFund ? "fund" : l.status === S.Active && isBorrower ? "pay" : l.status === S.Active && defaultable ? "default" : pending > 0n ? "withdraw" : null;

  return (
    <div className="mx-auto w-full max-w-[640px]">
      <BackLink />

      <motion.section aria-labelledby="kredi-baslik" className="mt-6" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={T.enter}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 id="kredi-baslik" className="text-body font-medium text-text-2">
            Kredi <span className="num">#{id}</span>
            <span className="ml-2 text-text-3">{isBorrower ? "· borçlusun" : isGuarantor ? "· kefilsin" : ""}</span>
          </h1>
          <StatusTag status={l.status} />
        </div>
        <p className="num mt-3 text-[clamp(48px,8vw,72px)] font-medium leading-none tracking-[-0.03em] text-text">
          {mon(l.principal)}<span className="ml-3 text-title font-normal tracking-normal text-text-3">MON</span>
        </p>
        <p className={`mt-4 text-lead ${late ? "text-default" : "text-text-2"}`} aria-live="polite">{headline(l, isBorrower, isGuarantor, left, defaultable, due)}</p>

        {/* ilerleme: ödenen / toplam borç */}
        <div className="mt-8">
          <div className="flex items-baseline justify-between text-small">
            <span className="text-text-3">Ödenen</span>
            <span className="num text-text"><span className="font-medium">{mon(l.repaid)}</span><span className="text-text-3"> / {mon(l.totalDue)} MON</span></span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line-strong" aria-hidden>
            <motion.div className={`h-full origin-left rounded-full ${l.status === S.Defaulted ? "bg-default" : "bg-paid"}`}
              initial={{ scaleX: 0 }} animate={{ scaleX: paidPct / 100 }} transition={{ duration: 0.6, ease: [0.2, 0, 0, 1], delay: 0.1 }} />
          </div>
          <p className="num mt-2 text-small text-text-3">{started ? `${l.paidCount}/${l.installments} taksit ödendi` : `${l.installments} taksit, kefil gelince başlar`}</p>
        </div>
      </motion.section>

      <section className="mt-8 flex flex-col gap-3 empty:hidden sm:flex-row sm:flex-wrap" aria-busy={busy} aria-label="İşlemler">
        {canFund && <button className={primary === "fund" ? "btn" : "btn-quiet"} disabled={busy || lowFund} onClick={() => onAct("Kefil oldun", "fundLoan", [bid], l.principal)}>{busy ? "Gönderiliyor…" : `Kefil ol ve parayı ver (${mon(l.principal)} MON)`}</button>}
        {l.status === S.Active && isBorrower && (
          <>
            <button className="btn" disabled={busy || lowPay} onClick={() => onAct("Taksit ödemesi", "payInstallment", [bid], due)}>{busy ? "Gönderiliyor…" : `Taksiti öde (${mon(due)} MON)`}</button>
            <button className="btn-quiet min-h-11" disabled={busy || lowRepayAll} onClick={() => onAct("Tüm borç ödemesi", "repayAll", [bid], remaining)}>Tümünü öde ({mon(remaining)} MON)</button>
          </>
        )}
        {l.status === S.Active && defaultable && <button className={primary === "default" ? "btn-danger" : "btn-quiet min-h-11 text-default"} disabled={busy} onClick={() => onAct("Temerrüt bildirimi", "reportDefault", [bid])}>Temerrüt bildir</button>}
        {pending > 0n && <button className={primary === "withdraw" ? "btn" : "btn-quiet min-h-11"} disabled={busy} onClick={() => onAct("Çekim", "withdraw", [])}>Bekleyen {mon(pending)} MON’u çek</button>}
        {isBorrower && l.status === S.Requested && <button className="btn-quiet min-h-11" disabled={busy} onClick={() => onAct("Talep iptali", "cancelRequest", [bid])}>Talebi iptal et</button>}
      </section>
      <div className="mt-3 space-y-3 empty:hidden">
        {canFund && lowFund && <p role="alert" className="note note-warn">Bakiyen yetersiz: kefil olmak için {mon(l.principal)} MON + gaz payı (0.01 MON) gerekli, bakiyen {mon(balance)} MON.</p>}
        {l.status === S.Active && isBorrower && lowPay && <p role="alert" className="note note-warn">Bakiyen bu taksite yetmiyor ({mon(due)} MON + gaz payı 0.01 MON gerekli).</p>}
        {l.status === S.Requested && !canFund && !isBorrower && <p className="text-small text-text-3">Bu talep başka bir kefile ayrılmış.</p>}
      </div>

      <div className="mt-12 divide-y divide-line border-y border-line">
        {l.status === S.Active && (
          <Fold title="Taksit takvimi" meta={`${l.paidCount}/${l.installments}`} open>
            <ol className="divide-y divide-line text-small">
              {Array.from({ length: l.installments }, (_, i) => {
                const at = fundedAt + (i + 1) * interval;
                const paid = i < l.paidCount;
                const next = i === l.paidCount;
                return (
                  <li key={i} className="grid min-h-11 grid-cols-[88px_1fr_auto] items-center gap-4">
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
          </Fold>
        )}
        <Fold title="Koşullar" meta={`%${l.premiumBps / 100} prim`}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-small">
            <Kv k="Borçlu" v={<a className="hex link" href={addrUrl(l.borrower)} target="_blank" rel="noreferrer">{short(l.borrower)}{isBorrower && " (sen)"}</a>} />
            <Kv k="Kefil" v={<span className="hex">{guarantor}</span>} />
            <Kv k="Teminat (%15)" v={`${mon(l.collateral)} MON`} />
            <Kv k="Prim" v={`%${l.premiumBps / 100}  ${mon(l.premium)} MON`} />
            <Kv k="Toplam borç" v={`${mon(l.totalDue)} MON`} />
            <Kv k="Ödenen" v={`${mon(l.repaid)} MON`} />
          </dl>
        </Fold>
        <Fold title="Borçlunun sicili" meta={p.defaultedCount > 0 ? `${p.defaultedCount} temerrüt` : `itibar ${p.rep}`} warn={p.defaultedCount > 0}>
          <dl className="grid grid-cols-3 gap-4">
            <Stat k="İtibar" v={String(p.rep)} />
            <Stat k="Temerrüt" v={String(p.defaultedCount)} tone={p.defaultedCount > 0 ? "text-default" : "text-text"} />
            <Stat k="Farklı kefil" v={String(p.uniqueGuarantors)} />
          </dl>
          <p className="mt-4 text-small text-text-3">{p.repaidCount} kredi ödedi, toplam {mon(p.borrowedTotal)} MON borçlandı. Sicil zincirde, silinmez.</p>
        </Fold>
      </div>
    </div>
  );
}

function Fold({ title, meta, open, warn, children }: { title: string; meta?: string; open?: boolean; warn?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group">
      <summary className="flex min-h-14 items-center justify-between gap-4">
        <span className="text-body font-medium text-text">{title}</span>
        <span className="flex items-center gap-3">
          {meta && <span className={`num text-small ${warn ? "text-default" : "text-text-3"}`}>{meta}</span>}
          <Chevron dir="down" className="chev text-text-3" />
        </span>
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  );
}

const Kv = ({ k, v }: { k: string; v: React.ReactNode }) => (<><dt className="text-text-3">{k}</dt><dd className="num text-right text-text">{v}</dd></>);
const Stat = ({ k, v, tone = "text-text" }: { k: string; v: string; tone?: string }) => (
  <div className="min-w-0">
    <dt className="text-small text-text-3">{k}</dt>
    <dd className={`num mt-1 text-title font-medium ${tone}`}>{v}</dd>
  </div>
);
