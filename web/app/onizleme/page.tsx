"use client";
// Tasarım önizlemesi: bileşenler STATİK örnek veriyle (zincire bağlanmaz). Görsel doğrulama içindir.
import { parseEther, type Address } from "viem";
import { AccountSummary } from "@/components/AccountCard";
import { ErrorNote } from "@/components/ErrorNote";
import { HomeLayout, Intro, LoanLists } from "@/components/Home";
import { LoanDetailView } from "@/components/LoanView";
import { RequestFormView } from "@/components/RequestForm";
import { SpeedPanelView } from "@/components/SpeedPanel";
import { TxReceipt } from "@/components/TxBanner";
import type { LedgerEntry } from "@/components/txLog";
import { S, ZERO, type Loan, type Profile } from "@/lib/kefalet";

const ME = "0x5a8b9abDF76836C9E55ee1CC8CAc4B9A028C6D16" as Address;
const AYSE = "0x3f1c42E0b7aD9e5F0c6B8a21D4e7f9A0b1C2d3E4" as Address;
const MERT = "0x9b2E7d10C4a8F3e6D5b0A1c2E3f4D5a6B7c8D9e0" as Address;
const T0 = 1_766_160_000;
const e = (v: string) => parseEther(v);

function loan(over: Partial<Loan>): Loan {
  return {
    borrower: AYSE, guarantor: ZERO, designated: ZERO,
    principal: e("0.5"), collateral: e("0.075"), premium: e("0.03"), totalDue: e("0.53"), repaid: 0n,
    interval: 60n, createdAt: BigInt(T0), fundedAt: 0n, premiumBps: 600, installments: 3, paidCount: 0, status: S.Requested,
    ...over,
  };
}

const L14 = loan({});
const L12 = loan({ borrower: MERT, guarantor: ME, principal: e("1.2"), collateral: e("0.18"), premium: e("0.048"), totalDue: e("1.248"), repaid: e("0.624"), installments: 4, paidCount: 2, premiumBps: 400, fundedAt: BigInt(T0 - 150), status: S.Active });
const L9 = loan({ borrower: ME, guarantor: AYSE, principal: e("0.8"), collateral: e("0.12"), premium: e("0.064"), totalDue: e("0.864"), repaid: e("0.864"), paidCount: 3, premiumBps: 800, fundedAt: BigInt(T0 - 900), status: S.Repaid });
const L7 = loan({ borrower: ME, guarantor: MERT, principal: e("0.3"), collateral: e("0.045"), premium: e("0.03"), totalDue: e("0.33"), repaid: e("0.11"), paidCount: 1, premiumBps: 1000, fundedAt: BigInt(T0 - 2000), status: S.Defaulted });

const PROFILE: Profile = { rep: 3, repaidCount: 2, defaultedCount: 0, guaranteedCount: 1, uniqueGuarantors: 3, openLoans: 1, borrowedTotal: e("2.1") };
const LEDGER: LedgerEntry[] = [
  { label: "Kefil oldun", ms: 412, hash: "0x8e4f2a91c0d37b56e1f9a2c4d6b8e0f1a3c5d7e9f0b2c4d6e8f0a1b3c5d7e9f1" },
  { label: "Taksit ödemesi", ms: 388, hash: "0x1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f809" },
  { label: "Kredi talebi", ms: 451, hash: "0x2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a" },
  { label: "Taksit ödemesi", ms: 367, hash: "0x3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b" },
  { label: "Temerrüt bildirimi", ms: 529, hash: "0x4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c" },
  { label: "Kredi talebi", ms: 402, hash: "0x5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d" },
];
const noop = () => {};

export default function Onizleme() {
  return (
    <div className="space-y-20">
      <p className="note note-warn">Önizleme: statik örnek veri, zincire bağlı değil.</p>

      <HomeLayout
        intro={<Intro step={3} />}
        aside={
          <>
            <SpeedPanelView state={{ kind: "done", label: "Kefil oldun", ms: 412, hash: LEDGER[0].hash }} log={LEDGER} />
            <AccountSummary address={ME} balance={e("3.2475")} profile={PROFILE} premiumBps={400} onCopy={noop}>
              <div className="flex flex-wrap gap-2"><button className="btn-quiet">Anahtarı dışa aktar</button><button className="btn-quiet">Anahtar içe aktar</button></div>
            </AccountSummary>
          </>
        }
      >
        <ErrorNote raw="HTTP request failed. Status: 429 URL: https://testnet-rpc.monad.xyz" short="Ağ yoğun, okuma birazdan tekrar denenecek." className="note note-warn" />
        <RequestFormView
          amount="0.5" setAmount={noop} nText="3" setNText={noop} interval={60n} setIv={noop} who="" setWho={noop}
          principal={e("0.5")} nOk whoOk quoteError={false} busy={false} lowBal={false} onSubmit={(ev) => ev.preventDefault()}
          q={{ collateral: e("0.075"), premiumBps: 400, installment: e("0.1734"), totalDue: e("0.52"), fee: e("0.01") }}
        />
        <LoanLists open={[{ id: 14, loan: L14 }]} mine={[{ id: 9, loan: L9 }, { id: 7, loan: L7 }]} backed={[{ id: 12, loan: L12 }]} me={ME} loading={false} />
      </HomeLayout>

      <section className="space-y-6 border-t border-line pt-10">
        <h2 className="text-small text-text-3">Kredi ayrıntısı (aktif, kefil sensin)</h2>
        <LoanDetailView
          id={12} loan={L12} profile={PROFILE} me={ME} now={T0} nextDue={T0 + 42} due={e("0.312")} defaultable={false}
          pending={0n} balance={e("3.2475")} busy={false} onAct={noop}
        />
      </section>

      <section className="space-y-6 border-t border-line pt-10">
        <h2 className="text-small text-text-3">İşlem durumları</h2>
        <div className="grid gap-6 lg:grid-cols-3">
          <TxReceipt floating={false} state={{ kind: "busy", label: "Taksit ödemesi" }} log={LEDGER} liveMs={238} />
          <TxReceipt floating={false} state={{ kind: "done", label: "Kefil oldun", ms: 412, hash: LEDGER[0].hash }} log={LEDGER} onClose={noop} />
          <TxReceipt floating={false} state={{ kind: "error", label: "Kredi talebi", message: "insufficient funds for gas * price + value" }} log={LEDGER} onClose={noop} />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <SpeedPanelView state={{ kind: "idle" }} log={[]} />
          <SpeedPanelView state={{ kind: "busy", label: "Kredi talebi" }} log={LEDGER.slice(1)} liveMs={238} />
        </div>
        <LoanLists open={[]} mine={[]} backed={[]} loading={false} />
      </section>
    </div>
  );
}
