"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { parseEther } from "viem";
import { useAccount } from "@/lib/account";
import { addrUrl } from "@/lib/chain";
import { dur, KEFALET_ADDRESS, loadLoan, mon, nowSec, S, same, short, ZERO } from "@/lib/kefalet";
import { sendKefalet } from "@/lib/tx";
import { usePoll } from "@/lib/usePoll";
import { ErrorNote } from "./ErrorNote";
import { AccountCard } from "./AccountCard";
import { StatusTag } from "./Home";
import { Steps } from "./Steps";

export function LoanView({ id }: { id: number }) {
  const acc = useAccount();
  const { data, error, refresh } = usePoll(
    acc && KEFALET_ADDRESS ? () => loadLoan(id, acc.address) : null,
    acc && KEFALET_ADDRESS ? `${id}:${acc.address}` : "",
  );
  const [, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const [busy, setBusy] = useState(false);

  if (!KEFALET_ADDRESS) return <p className="rounded border border-gold bg-[#f6ecd0] p-3 text-sm text-[#4a3a0c]">Kontrat adresi ayarlanmadı.</p>;
  if (!data || !acc) return <div className="space-y-3"><div className="sheet h-32 animate-pulse" aria-label="Yükleniyor" />{error && <ErrorNote raw={error} short={error.includes("UnknownLoan") ? "Böyle bir kredi yok." : "Okunuyor… ağ yoğun olabilir, birazdan tekrar denenecek."} className="text-sm font-medium text-[#4a3a0c]" />}</div>;

  const { loan: l, profile: p, clock } = data;
  const isBorrower = same(l.borrower, acc.address);
  const now = nowSec(clock);
  const act = async (label: string, fn: "fundLoan" | "cancelRequest" | "payInstallment" | "repayAll" | "reportDefault" | "withdraw", args: unknown[], value = 0n) => {
    setBusy(true);
    await sendKefalet(acc, label, fn, args, value);
    setBusy(false);
    refresh();
  };
  const bid = BigInt(id);
  const canFund = l.status === S.Requested && !isBorrower && (same(l.designated, ZERO) || same(l.designated, acc.address));
  const remaining = l.totalDue - l.repaid;
  const left = data.nextDue - now;
  const interval = Number(l.interval);
  const fundedAt = Number(l.fundedAt);

  // Gaz payı: tutar + küçük tampon yoksa uyar ve kilitle.
  const GAS_BUFFER = parseEther("0.01");
  const lowFund = data.balance < l.principal + GAS_BUFFER;
  const lowPay = data.balance < data.due + GAS_BUFFER;
  const lowRepayAll = data.balance < remaining + GAS_BUFFER;
  const step: 1 | 2 | 3 = l.status === S.Requested ? 2 : l.status === S.Cancelled ? 1 : 3;
  const outcome = l.status === S.Repaid ? "repaid" : l.status === S.Defaulted ? "defaulted" : l.status === S.Cancelled ? "cancelled" : undefined;
  const warn = "rounded border border-gold bg-[#f6ecd0] p-3 text-sm text-[#4a3a0c]";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="min-w-0 space-y-6">
        <Link href="/" className="inline-block text-sm text-muted underline underline-offset-2">← Tüm krediler</Link>
        <section aria-label="Kredi özeti">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl sm:text-4xl">Kredi <span className="num">#{id}</span> · <span className="num">{mon(l.principal)} MON</span></h1>
            <StatusTag status={l.status} />
          </div>
          <div className="mt-4"><Steps current={step} outcome={outcome} /></div>
        </section>

        <section className="sheet sheet-pad">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <Kv k="Borçlu" v={<a className="num underline underline-offset-2" href={addrUrl(l.borrower)} target="_blank" rel="noreferrer">{short(l.borrower)}{isBorrower && " (sen)"}</a>} />
            <Kv k="Kefil" v={same(l.guarantor, ZERO) ? (same(l.designated, ZERO) ? "henüz yok" : `bekleniyor: ${short(l.designated)}`) : `${short(l.guarantor)}${same(l.guarantor, acc.address) ? " (sen)" : ""}`} />
            <Kv k="Teminat (%15)" v={`${mon(l.collateral)} MON`} />
            <Kv k="Prim" v={`%${l.premiumBps / 100} · ${mon(l.premium)} MON`} />
            <Kv k="Toplam borç" v={`${mon(l.totalDue)} MON`} />
            <Kv k="Ödenen" v={`${mon(l.repaid)} MON · ${l.paidCount}/${l.installments}`} />
          </dl>
        </section>

        <section className={`rounded-md border p-5 ${p.defaultedCount > 0 ? "border-stamp bg-[#f7e4df]" : "border-rule bg-card"}`}>
          <h2 className="text-lg">Borçlunun sicili</h2>
          <div className="mt-3 flex items-end gap-6">
            <div><div className="text-sm text-muted">İtibar puanı</div><div className="num text-5xl font-semibold leading-none text-seal">{p.rep}</div></div>
            <Stat k="Temerrüt" v={String(p.defaultedCount)} bad={p.defaultedCount > 0} />
            <Stat k="Farklı kefil" v={String(p.uniqueGuarantors)} />
          </div>
          <p className="mt-3 text-xs text-muted">{p.repaidCount} kredi ödedi · toplam {mon(p.borrowedTotal)} MON borçlandı. Sicil zincirde, silinmez.</p>
        </section>

        {l.status === S.Active && (
          <section className="sheet sheet-pad">
            <h2 className="text-lg">Taksit takvimi</h2>
            <div className={`mt-1 text-sm ${left < 0 ? "font-semibold text-stamp" : "text-muted"}`}>
              {left >= 0 ? `Sıradaki taksite ${dur(left)} var · ${mon(data.due)} MON` : `Vade ${dur(left)} önce geçti${data.defaultable ? " — temerrüt bildirilebilir" : " — ek süre işliyor"}`}
            </div>
            <ol className="mt-3 divide-y divide-rule text-sm">
              {Array.from({ length: l.installments }, (_, i) => {
                const at = fundedAt + (i + 1) * interval;
                const paid = i < l.paidCount;
                return (
                  <li key={i} className="flex justify-between py-1.5">
                    <span><span className={paid ? "font-semibold text-seal" : "text-muted"}>{paid ? "Ödendi" : "Bekliyor"}</span> · {i + 1}. taksit</span>
                    <span className="num text-xs text-muted">{paid ? "" : new Date(at * 1000).toLocaleString("tr-TR")}</span>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        <section className="flex flex-wrap gap-2" aria-busy={busy} aria-label="İşlemler">
          {canFund && <button className="btn" disabled={busy || lowFund} onClick={() => act("Kefil oldun", "fundLoan", [bid], l.principal)}>{busy ? "Gönderiliyor…" : `Kefil ol ve parayı ver (${mon(l.principal)} MON)`}</button>}
          {isBorrower && l.status === S.Requested && <button className="btn-quiet" disabled={busy} onClick={() => act("Talep iptali", "cancelRequest", [bid])}>Talebi iptal et</button>}
          {l.status === S.Active && isBorrower && (
            <>
              <button className="btn" disabled={busy || lowPay} onClick={() => act("Taksit ödemesi", "payInstallment", [bid], data.due)}>{busy ? "Gönderiliyor…" : `Taksiti öde (${mon(data.due)} MON)`}</button>
              <button className="btn-quiet" disabled={busy || lowRepayAll} onClick={() => act("Tüm borç ödemesi", "repayAll", [bid], remaining)}>Tümünü öde ({mon(remaining)} MON)</button>
            </>
          )}
          {l.status === S.Active && data.defaultable && <button className="btn-danger" disabled={busy} onClick={() => act("Temerrüt bildirimi", "reportDefault", [bid])}>Temerrüt bildir</button>}
          {data.pending > 0n && <button className="btn-quiet" disabled={busy} onClick={() => act("Çekim", "withdraw", [])}>Bekleyen {mon(data.pending)} MON’u çek</button>}
        </section>
        {canFund && lowFund && <p role="alert" className={warn}>Bakiyen yetersiz: kefil olmak için {mon(l.principal)} MON + gaz payı (0.01 MON) gerekli, bakiyen {mon(data.balance)} MON.</p>}
        {l.status === S.Active && isBorrower && lowPay && <p role="alert" className={warn}>Bakiyen bu taksite yetmiyor ({mon(data.due)} MON + gaz payı 0.01 MON gerekli).</p>}
        {l.status === S.Requested && !canFund && !isBorrower && <p className="text-sm text-muted">Bu talep başka bir kefile ayrılmış.</p>}
        {l.status === S.Repaid && <p className="rounded border border-seal p-3 text-sm font-medium text-seal">Ödendi. Teminat borçluya döndü, itibar güncellendi.</p>}
        {l.status === S.Defaulted && <p className="rounded border border-stamp p-3 text-sm font-medium text-stamp">Temerrüde düştü. Teminat kefile geçti, borçlunun sicili kalıcı olarak işaretlendi.</p>}
      </div>
      <div className="lg:sticky lg:top-6 lg:self-start"><AccountCard balance={data.balance} /></div>
    </div>
  );
}

const Kv = ({ k, v }: { k: string; v: React.ReactNode }) => (<><dt className="text-muted">{k}</dt><dd className="num text-right">{v}</dd></>);
const Stat = ({ k, v, bad }: { k: string; v: string; bad?: boolean }) => (
  <div><div className="text-sm text-muted">{k}</div><div className={`num text-2xl font-semibold ${bad ? "text-stamp" : ""}`}>{v}</div></div>
);
