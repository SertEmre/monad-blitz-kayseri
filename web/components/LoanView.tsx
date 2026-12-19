"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAccount } from "@/lib/account";
import { addrUrl } from "@/lib/chain";
import { dur, KEFALET_ADDRESS, loadLoan, mon, nowSec, S, same, short, STATUS, ZERO } from "@/lib/kefalet";
import { sendKefalet } from "@/lib/tx";
import { usePoll } from "@/lib/usePoll";
import { AccountCard } from "./AccountCard";

export function LoanView({ id }: { id: number }) {
  const acc = useAccount();
  const { data, error, refresh } = usePoll(
    acc && KEFALET_ADDRESS ? () => loadLoan(id, acc.address) : null,
    acc && KEFALET_ADDRESS ? `${id}:${acc.address}` : "",
  );
  const [, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const [busy, setBusy] = useState(false);

  if (!KEFALET_ADDRESS) return <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm">Kontrat adresi ayarlanmadı.</p>;
  if (!data || !acc) return <div className="space-y-3"><div className="h-24 animate-pulse rounded-2xl bg-stone-100" />{error && <p className="text-sm text-amber-800">{error.includes("UnknownLoan") ? "Böyle bir kredi yok." : `Okunuyor… (${error})`}</p>}</div>;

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

  return (
    <div className="space-y-4">
      <Link href="/" className="text-sm text-stone-500 underline">← Geri</Link>
      <section className="rounded-2xl border border-stone-200 bg-white p-4">
        <div className="flex items-start justify-between">
          <h1 className="text-xl font-semibold">Kredi #{id} · {mon(l.principal)} MON</h1>
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs">{STATUS[l.status]}</span>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
          <Kv k="Borçlu" v={<a className="underline" href={addrUrl(l.borrower)} target="_blank" rel="noreferrer">{short(l.borrower)}{isBorrower && " (sen)"}</a>} />
          <Kv k="Kefil" v={same(l.guarantor, ZERO) ? (same(l.designated, ZERO) ? "henüz yok" : `bekleniyor: ${short(l.designated)}`) : `${short(l.guarantor)}${same(l.guarantor, acc.address) ? " (sen)" : ""}`} />
          <Kv k="Teminat (%15)" v={`${mon(l.collateral)} MON`} />
          <Kv k="Prim" v={`%${l.premiumBps / 100} · ${mon(l.premium)} MON`} />
          <Kv k="Toplam borç" v={`${mon(l.totalDue)} MON`} />
          <Kv k="Ödenen" v={`${mon(l.repaid)} MON · ${l.paidCount}/${l.installments}`} />
        </dl>
      </section>

      <section className={`rounded-2xl border p-4 ${p.defaultedCount > 0 ? "border-red-300 bg-red-50" : "border-stone-200 bg-white"}`}>
        <h2 className="font-semibold">Borçlunun sicili</h2>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Stat k="İtibar" v={String(p.rep)} />
          <Stat k="Temerrüt" v={String(p.defaultedCount)} bad={p.defaultedCount > 0} />
          <Stat k="Farklı kefil" v={String(p.uniqueGuarantors)} />
        </div>
        <p className="mt-2 text-xs text-stone-500">{p.repaidCount} kredi ödedi · toplam {mon(p.borrowedTotal)} MON borçlandı. Sicil zincirde, silinmez.</p>
      </section>

      {l.status === S.Active && (
        <section className="rounded-2xl border border-stone-200 bg-white p-4">
          <h2 className="font-semibold">Taksit takvimi</h2>
          <div className={`mt-1 text-sm ${left < 0 ? "font-medium text-red-700" : "text-stone-600"}`}>
            {left >= 0 ? `Sıradaki taksite ${dur(left)} var · ${mon(data.due)} MON` : `Vade ${dur(left)} önce geçti${data.defaultable ? " — temerrüt bildirilebilir" : " — ek süre işliyor"}`}
          </div>
          <ol className="mt-2 space-y-1 text-sm">
            {Array.from({ length: l.installments }, (_, i) => {
              const at = fundedAt + (i + 1) * interval;
              const paid = i < l.paidCount;
              return (
                <li key={i} className="flex justify-between">
                  <span>{paid ? "✓" : "○"} {i + 1}. taksit</span>
                  <span className={paid ? "text-emerald-700" : "text-stone-500"}>{paid ? "ödendi" : new Date(at * 1000).toLocaleString("tr-TR")}</span>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section className="flex flex-wrap gap-2">
        {canFund && <button className="btn" disabled={busy} onClick={() => act("Kefil oldun", "fundLoan", [bid], l.principal)}>Kefil ol ve parayı ver ({mon(l.principal)} MON)</button>}
        {isBorrower && l.status === S.Requested && <button className="btn-quiet" disabled={busy} onClick={() => act("Talep iptali", "cancelRequest", [bid])}>Talebi iptal et</button>}
        {l.status === S.Active && isBorrower && (
          <>
            <button className="btn" disabled={busy} onClick={() => act("Taksit ödemesi", "payInstallment", [bid], data.due)}>Taksiti öde ({mon(data.due)} MON)</button>
            <button className="btn" disabled={busy} onClick={() => act("Tüm borç ödemesi", "repayAll", [bid], remaining)}>Tümünü öde ({mon(remaining)} MON)</button>
          </>
        )}
        {l.status === S.Active && data.defaultable && <button className="btn-danger" disabled={busy} onClick={() => act("Temerrüt bildirimi", "reportDefault", [bid])}>Temerrüt bildir</button>}
        {data.pending > 0n && <button className="btn-quiet" disabled={busy} onClick={() => act("Çekim", "withdraw", [])}>Bekleyen {mon(data.pending)} MON’u çek</button>}
      </section>
      {l.status === S.Requested && !canFund && !isBorrower && <p className="text-sm text-stone-500">Bu talep başka bir kefile ayrılmış.</p>}
      {l.status === S.Repaid && <p className="text-sm text-emerald-800">Ödendi. Teminat borçluya döndü, itibar güncellendi.</p>}
      {l.status === S.Defaulted && <p className="text-sm text-red-800">Temerrüde düştü. Teminat kefile geçti, borçlunun sicili kalıcı olarak işaretlendi.</p>}

      <AccountCard balance={data.balance} />
    </div>
  );
}

const Kv = ({ k, v }: { k: string; v: React.ReactNode }) => (<><dt className="text-stone-500">{k}</dt><dd className="text-right">{v}</dd></>);
const Stat = ({ k, v, bad }: { k: string; v: string; bad?: boolean }) => (
  <div className="rounded-xl bg-white/70 p-2"><div className="text-[11px] text-stone-500">{k}</div><div className={`text-lg font-semibold ${bad ? "text-red-700" : ""}`}>{v}</div></div>
);
