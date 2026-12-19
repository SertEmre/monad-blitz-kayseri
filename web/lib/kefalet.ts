import { BaseError, ContractFunctionRevertedError, formatEther, isAddress, type Address } from "viem";
import { kefaletAbi } from "./abi/Kefalet";
import { publicClient } from "./chain";

const raw = process.env.NEXT_PUBLIC_KEFALET_ADDRESS;
export const KEFALET_ADDRESS: Address | null = raw && isAddress(raw) ? raw : null;

export const STATUS = ["None", "Talep", "Aktif", "Ödendi", "Temerrüt", "İptal"] as const;
export const S = { Requested: 1, Active: 2, Repaid: 3, Defaulted: 4, Cancelled: 5 } as const;

export type Loan = {
  borrower: Address; guarantor: Address; designated: Address;
  principal: bigint; collateral: bigint; premium: bigint; totalDue: bigint; repaid: bigint;
  interval: bigint; createdAt: bigint; fundedAt: bigint;
  premiumBps: number; installments: number; paidCount: number; status: number;
};
export type Profile = {
  rep: number; repaidCount: number; defaultedCount: number; guaranteedCount: number;
  uniqueGuarantors: number; openLoans: number; borrowedTotal: bigint;
};

export const ZERO = "0x0000000000000000000000000000000000000000" as Address;
export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
export const same = (a?: string, b?: string) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

export function mon(v: bigint, max = 4) {
  const s = formatEther(v);
  const [i, f = ""] = s.split(".");
  const fr = f.slice(0, max).replace(/0+$/, "");
  return fr ? `${i},${fr}` : i;
}

export function dur(sec: number) {
  const s = Math.abs(Math.floor(sec));
  if (s < 90) return `${s} sn`;
  if (s < 5400) return `${Math.round(s / 60)} dk`;
  if (s < 129600) return `${Math.round(s / 3600)} sa`;
  return `${Math.round(s / 86400)} gün`;
}

// --- okumalar (tek JSON-RPC batch + multicall; polling ≥4 sn) ---
const c = () => {
  if (!KEFALET_ADDRESS) throw new Error("no-address");
  return { address: KEFALET_ADDRESS, abi: kefaletAbi } as const;
};

export type Clock = { blockTs: number; at: number };
export const nowSec = (k: Clock) => k.blockTs + (performance.now() - k.at) / 1000;

export async function loadHome(me: Address) {
  const t = performance.now();
  const [count, block, balance, profile, mine, backed, premiumBps] = await Promise.all([
    publicClient.readContract({ ...c(), functionName: "loanCount" }),
    publicClient.getBlock(),
    publicClient.getBalance({ address: me }),
    publicClient.readContract({ ...c(), functionName: "profileOf", args: [me] }),
    publicClient.readContract({ ...c(), functionName: "loansOfBorrower", args: [me] }),
    publicClient.readContract({ ...c(), functionName: "loansOfGuarantor", args: [me] }),
    publicClient.readContract({ ...c(), functionName: "premiumBpsFor", args: [me] }),
  ]);
  const n = Number(count);
  const from = Math.max(0, n - 50);
  const loans = n
    ? ((await publicClient.readContract({ ...c(), functionName: "getLoans", args: [BigInt(from), BigInt(n - from)] })) as readonly Loan[])
    : [];
  const list = loans.map((l, i) => ({ id: from + i, loan: l as Loan }));
  return {
    clock: { blockTs: Number(block.timestamp), at: t } as Clock,
    balance, profile: profile as Profile, premiumBps: Number(premiumBps), list,
    mine: mine.map(Number), backed: backed.map(Number), total: n,
  };
}

export async function loadLoan(id: number, me: Address) {
  const t = performance.now();
  const [loan, block, balance, due, nextDue, defaultable, pending] = await Promise.all([
    publicClient.readContract({ ...c(), functionName: "getLoan", args: [BigInt(id)] }),
    publicClient.getBlock(),
    publicClient.getBalance({ address: me }),
    publicClient.readContract({ ...c(), functionName: "amountDue", args: [BigInt(id)] }),
    publicClient.readContract({ ...c(), functionName: "nextDueAt", args: [BigInt(id)] }),
    publicClient.readContract({ ...c(), functionName: "isDefaultable", args: [BigInt(id)] }),
    publicClient.readContract({ ...c(), functionName: "pending", args: [me] }),
  ]);
  const l = loan as Loan;
  const profile = (await publicClient.readContract({ ...c(), functionName: "profileOf", args: [l.borrower] })) as Profile;
  return {
    clock: { blockTs: Number(block.timestamp), at: t } as Clock,
    loan: l, balance, due, nextDue: Number(nextDue), defaultable, pending, profile,
  };
}

export async function loadQuote(me: Address, principal: bigint, installments: number) {
  const q = await publicClient.readContract({ ...c(), functionName: "quote", args: [me, principal, installments] });
  return { premiumBps: q[0], collateral: q[1], fee: q[2], premium: q[3], totalDue: q[4], installment: q[5] };
}

// --- hata eşleme: custom error adı → insan dili ---
export function humanError(e: unknown): string {
  if (e instanceof BaseError) {
    const r = e.walk((x) => x instanceof ContractFunctionRevertedError);
    if (r instanceof ContractFunctionRevertedError) {
      const n = r.data?.errorName;
      const a = (r.data?.args ?? []) as readonly unknown[];
      switch (n) {
        case "WrongValue": return `Tutar tutmuyor: ${mon(a[0] as bigint)} MON gönderilmeli (gönderilen ${mon(a[1] as bigint)}).`;
        case "BadParams": return "Tutar, taksit sayısı ya da aralık sınırların dışında.";
        case "WrongStatus": return "Bu kredi artık bu işlem için uygun değil. Sayfayı yenile.";
        case "NotBorrower": return "Bunu yalnız borçlu yapabilir.";
        case "SelfGuarantee": return "Kendine kefil olamazsın.";
        case "NotDesignated": return `Bu talep belli bir kefile açık: ${short(String(a[0]))}.`;
        case "NotDefaultable": return "Vade ve ek süre henüz dolmadı, temerrüt bildirilemez.";
        case "TooManyOpenLoans": return "En fazla 3 açık talebin olabilir.";
        case "NothingToWithdraw": return "Çekilecek bakiye yok.";
        case "TransferFailed": return "Transfer başarısız oldu.";
        case "UnknownLoan": return "Böyle bir kredi yok.";
        case "NotTreasury": return "Yetkin yok.";
        case "Reentrancy": return "İşlem çakıştı, tekrar dene.";
        default: if (n) return `Kontrat reddetti: ${n}`;
      }
    }
    if (/insufficient funds|exceeds the balance|InsufficientFunds/i.test(e.message)) return "Bakiyen yetmiyor (tutar + gas).";
    return e.shortMessage || e.message;
  }
  return e instanceof Error ? e.message : String(e);
}
