"use client";
// Tasarım önizlemesi: bileşenler STATİK örnek veriyle (zincire bağlanmaz). Görsel doğrulama içindir.
// ?ekran=<ad> tek bir durumu tam ekran gösterir (ekran görüntüsü için); parametresiz hepsi alt alta.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { parseEther, type Address } from "viem";
import { ErrorNote } from "@/components/ErrorNote";
import { HomeView, MyLoans, OpenRequests, type Tab } from "@/components/Home";
import { LoanDetailView } from "@/components/LoanView";
import { RequestFormView, type Quote } from "@/components/RequestForm";
import { Sheet } from "@/components/Sheet";
import { AccountPanel } from "@/components/TopBar";
import { TxMoment } from "@/components/TxToast";
import type { LedgerEntry } from "@/components/txLog";
import type { TxState } from "@/lib/txStore";
import { S, ZERO, type Loan, type Profile } from "@/lib/kefalet";

const ME = "0x5a8b9abDF76836C9E55ee1CC8CAc4B9A028C6D16" as Address;
const KEFIL = "0x7c4E2b91aF03d6E58c1B9a7D2e4F6a8C0b1D3e5F" as Address;
const AYSE = "0x3f1c42E0b7aD9e5F0c6B8a21D4e7f9A0b1C2d3E4" as Address;
const MERT = "0x9b2E7d10C4a8F3e6D5b0A1c2E3f4D5a6B7c8D9e0" as Address;
const T0 = 1_766_160_000;
const e = (v: string) => parseEther(v);

function loan(over: Partial<Loan>): Loan {
  return {
    borrower: AYSE, guarantor: ZERO, designated: ZERO,
    principal: e("0.5"), collateral: e("0.075"), premium: e("0.05"), totalDue: e("0.55"), repaid: 0n,
    interval: 60n, createdAt: BigInt(T0), fundedAt: 0n, premiumBps: 1000, installments: 3, paidCount: 0, status: S.Requested,
    ...over,
  };
}

const L14 = loan({});
const L15 = loan({ borrower: MERT, principal: e("1.2"), collateral: e("0.18"), premium: e("0.072"), totalDue: e("1.272"), premiumBps: 600, installments: 4, interval: 86400n });
const L12 = loan({ borrower: MERT, guarantor: ME, principal: e("1.2"), collateral: e("0.18"), premium: e("0.048"), totalDue: e("1.248"), repaid: e("0.624"), installments: 4, paidCount: 2, premiumBps: 400, fundedAt: BigInt(T0 - 150), status: S.Active });
const L11 = loan({ borrower: ME, guarantor: KEFIL, principal: e("0.5"), repaid: e("0.18334"), paidCount: 1, fundedAt: BigInt(T0 - 78), status: S.Active });
const L9 = loan({ borrower: ME, guarantor: AYSE, principal: e("0.8"), collateral: e("0.12"), premium: e("0.064"), totalDue: e("0.864"), repaid: e("0.864"), paidCount: 3, premiumBps: 800, fundedAt: BigInt(T0 - 900), status: S.Repaid });
const L7 = loan({ borrower: ME, guarantor: MERT, principal: e("0.3"), collateral: e("0.045"), premium: e("0.03"), totalDue: e("0.33"), repaid: e("0.11"), paidCount: 1, premiumBps: 1000, fundedAt: BigInt(T0 - 2000), status: S.Defaulted });

const PROFILE: Profile = { rep: 3, repaidCount: 2, defaultedCount: 0, guaranteedCount: 1, uniqueGuarantors: 3, openLoans: 1, borrowedTotal: e("2.1") };
const LEDGER: LedgerEntry[] = [
  { label: "Kefil oldun", ms: 412, hash: "0x8e4f2a91c0d37b56e1f9a2c4d6b8e0f1a3c5d7e9f0b2c4d6e8f0a1b3c5d7e9f1" },
  { label: "Taksit ödemesi", ms: 388, hash: "0x1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f809" },
  { label: "Kredi talebi", ms: 451, hash: "0x2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a" },
  { label: "Taksit ödemesi", ms: 367, hash: "0x3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b" },
  { label: "Temerrüt bildirimi", ms: 529, hash: "0x4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c" },
];
const Q: Quote = { collateral: e("0.075"), premiumBps: 1000, installment: e("0.18334"), totalDue: e("0.55"), fee: e("0.01") };
const noop = () => {};

const SCREENS = [
  "al-1", "al-2", "al-3", "al-4", "al-4-dusuk", "kefil", "kefil-bos", "kredilerim", "kredilerim-bos",
  "onay-bekliyor", "onay-tamam", "onay-hata", "detay-borclu", "detay-kefil", "detay-talep", "detay-odendi", "hesap", "hata",
] as const;
type Screen = (typeof SCREENS)[number];

function Wizard({ step, lowBal = false, who = "" }: { step: number; lowBal?: boolean; who?: string }) {
  const [s, setS] = useState(step);
  const [amount, setAmount] = useState("0.5");
  const [nText, setNText] = useState("3");
  const [iv, setIv] = useState(60n);
  const [w, setW] = useState(who);
  return (
    <RequestFormView amount={amount} setAmount={setAmount} nText={nText} setNText={setNText} interval={iv} setIv={setIv} who={w} setWho={setW}
      principal={e("0.5")} nOk whoOk quoteError={false} busy={false} lowBal={lowBal} onSubmit={(ev) => ev.preventDefault()} q={Q} step={s} setStep={setS} />
  );
}

function Home({ tab, step = 0, lowBal, notice, empty }: { tab: Tab; step?: number; lowBal?: boolean; notice?: React.ReactNode; empty?: boolean }) {
  const [t, setT] = useState(tab);
  return (
    <HomeView tab={t} onTab={setT} counts={{ kefil: empty ? 0 : 2, kredilerim: empty ? 0 : 4 }} notice={notice}
      al={<Wizard step={step} lowBal={lowBal} />}
      kefil={<OpenRequests items={empty ? [] : [{ id: 15, loan: L15 }, { id: 14, loan: L14 }]} loading={false} balance={e("3.2475")} busyId={null} onFund={noop} onAsk={() => setT("al")} />}
      kredilerim={<MyLoans items={empty ? [] : [{ id: 12, loan: L12 }, { id: 11, loan: L11 }, { id: 9, loan: L9 }, { id: 7, loan: L7 }]} me={ME} loading={false} onStart={() => setT("al")} />}
    />
  );
}

function Toast({ state, live }: { state: TxState; live?: number }) {
  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex justify-center sm:inset-x-auto sm:bottom-6 sm:right-6">
      <div className="pointer-events-auto w-full sm:w-[380px]"><TxMoment state={state} log={LEDGER} liveMs={live} onClose={noop} /></div>
    </div>
  );
}

const detail = (l: Loan, id: number, extra: Partial<{ due: bigint; nextDue: number; balance: bigint }> = {}) => (
  <LoanDetailView id={id} loan={l} profile={PROFILE} me={ME} now={T0} nextDue={extra.nextDue ?? T0 + 42} due={extra.due ?? e("0.18333")} defaultable={false}
    pending={0n} balance={extra.balance ?? e("3.2475")} busy={false} onAct={noop} />
);

function render(s: Screen) {
  switch (s) {
    case "al-1": return <Home tab="al" step={0} />;
    case "al-2": return <Home tab="al" step={1} />;
    case "al-3": return <Home tab="al" step={2} />;
    case "al-4": return <Home tab="al" step={3} />;
    case "al-4-dusuk": return <Home tab="al" step={3} lowBal />;
    case "kefil": return <Home tab="kefil" />;
    case "kefil-bos": return <Home tab="kefil" empty />;
    case "kredilerim": return <Home tab="kredilerim" />;
    case "kredilerim-bos": return <Home tab="kredilerim" empty />;
    case "onay-bekliyor": return <><Home tab="al" step={3} /><Toast state={{ kind: "busy", label: "Kredi talebi" }} live={238} /></>;
    case "onay-tamam": return <><Home tab="kredilerim" /><Toast state={{ kind: "done", label: "Kredi talebi", ms: 412, hash: LEDGER[0].hash }} /></>;
    case "onay-hata": return <><Home tab="al" step={3} /><Toast state={{ kind: "error", label: "Kredi talebi", message: "insufficient funds for gas * price + value" }} /></>;
    case "detay-borclu": return detail(L11, 11);
    case "detay-kefil": return detail(L12, 12, { nextDue: T0 - 20 });
    case "detay-talep": return <LoanDetailView id={14} loan={L14} profile={{ ...PROFILE, rep: 0, repaidCount: 0, uniqueGuarantors: 0, borrowedTotal: 0n }} me={ME} now={T0} nextDue={0} due={0n} defaultable={false} pending={0n} balance={e("3.2475")} busy={false} onAct={noop} />;
    case "detay-odendi": return detail(L9, 9);
    case "hesap": return (
      <><Home tab="al" />
        <Sheet open onClose={noop} label="Hesabın">
          <AccountPanel address={ME} info={{ slot: "borclu", busy: false, addr: { borclu: ME, kefil: KEFIL }, bal: { borclu: e("3.2475"), kefil: e("8.91") } }}
            log={LEDGER} balance={e("3.2475")} profile={PROFILE} premiumBps={400} onCopy={noop} onClose={noop}
            keys={<div className="flex gap-2"><button className="btn-quiet">Anahtarı dışa aktar</button></div>} />
        </Sheet>
      </>
    );
    case "hata": return <Home tab="kredilerim" notice={<ErrorNote raw="HTTP request failed. Status: 429 URL: https://testnet-rpc.monad.xyz" short="Ağ yoğun, okuma birazdan tekrar denenecek." className="note note-warn" />} />;
  }
}

function Gallery() {
  const p = useSearchParams().get("ekran");
  if (p && (SCREENS as readonly string[]).includes(p)) return render(p as Screen);
  return (
    <div className="space-y-24">
      <div className="mx-auto max-w-[640px]">
        <p className="note note-warn">Önizleme: statik örnek veri, zincire bağlı değil. Tek ekran için bir duruma tıkla.</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {SCREENS.map((s) => <li key={s}><Link className="btn-quiet min-h-9 px-3 text-small" href={`/onizleme?ekran=${s}`}>{s}</Link></li>)}
        </ul>
      </div>
      {SCREENS.filter((s) => !s.startsWith("onay") && s !== "hesap").map((s) => (
        <section key={s} id={s} className="space-y-6">
          <h2 className="hex mx-auto max-w-[640px] text-small text-text-3">{s}</h2>
          {render(s)}
        </section>
      ))}
      <section className="mx-auto max-w-[640px] space-y-4">
        <h2 className="hex text-small text-text-3">işlem anları</h2>
        <TxMoment state={{ kind: "busy", label: "Taksit ödemesi" }} log={LEDGER} liveMs={238} />
        <TxMoment state={{ kind: "done", label: "Kefil oldun", ms: 412, hash: LEDGER[0].hash }} log={LEDGER} onClose={noop} />
        <TxMoment state={{ kind: "error", label: "Kredi talebi", message: "insufficient funds for gas * price + value" }} log={LEDGER} onClose={noop} />
      </section>
    </div>
  );
}

export default function Onizleme() {
  return <Suspense fallback={null}><Gallery /></Suspense>;
}
