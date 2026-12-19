"use client";
import Link from "next/link";
import { useAccount } from "@/lib/account";
import { KEFALET_ADDRESS, mon, S, same, short, STATUS, loadHome, type Loan } from "@/lib/kefalet";
import { usePoll } from "@/lib/usePoll";
import { AccountCard } from "./AccountCard";
import { RequestForm } from "./RequestForm";

export function Home() {
  const acc = useAccount();
  const { data, error, refresh } = usePoll(
    acc && KEFALET_ADDRESS ? () => loadHome(acc.address) : null,
    acc && KEFALET_ADDRESS ? acc.address : "",
  );

  const open = data?.list.filter((x) => x.loan.status === S.Requested && !same(x.loan.borrower, acc?.address)
    && (same(x.loan.designated, "0x0000000000000000000000000000000000000000") || same(x.loan.designated, acc?.address))) ?? [];
  const mineSet = new Set(data?.mine ?? []);
  const backedSet = new Set(data?.backed ?? []);
  const mineList = data?.list.filter((x) => mineSet.has(x.id)).reverse() ?? [];
  const backedList = data?.list.filter((x) => backedSet.has(x.id)).reverse() ?? [];

  return (
    <div className="space-y-5">
      <AccountCard balance={data?.balance} profile={data?.profile} premiumBps={data?.premiumBps} />
      {!KEFALET_ADDRESS && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          Kontrat adresi ayarlanmadı. <code>NEXT_PUBLIC_KEFALET_ADDRESS</code> doldurulunca talepler burada görünür.
        </p>
      )}
      {error && <p className="text-sm text-amber-800">Ağ yoğun olabilir, okuma tekrar denenecek. ({error})</p>}

      {acc && KEFALET_ADDRESS && <RequestForm acc={acc} onDone={refresh} />}

      <Section title="Kefil bekleyen talepler" hint="Birine kefil olursan parayı sen verirsin; taksitler sana akar.">
        {!data ? <Skeleton /> : open.length === 0 ? <Empty>Henüz talep yok.</Empty> : open.map((x) => <Row key={x.id} id={x.id} loan={x.loan} me={acc?.address} />)}
      </Section>
      <Section title="Kredilerim" hint="Borçlu olduklarının.">
        {!data ? <Skeleton /> : mineList.length === 0 ? <Empty>Henüz kredin yok.</Empty> : mineList.map((x) => <Row key={x.id} id={x.id} loan={x.loan} me={acc?.address} />)}
      </Section>
      <Section title="Kefil olduklarım" hint="Parasını verdiklerin.">
        {!data ? <Skeleton /> : backedList.length === 0 ? <Empty>Henüz kimseye kefil olmadın.</Empty> : backedList.map((x) => <Row key={x.id} id={x.id} loan={x.loan} me={acc?.address} />)}
      </Section>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mb-2 text-sm text-stone-500">{hint}</p>
      <div className="space-y-2">{children}</div>
    </section>
  );
}
const Empty = ({ children }: { children: React.ReactNode }) => <p className="rounded-xl border border-dashed border-stone-300 p-4 text-sm text-stone-500">{children}</p>;
const Skeleton = () => <div className="h-14 animate-pulse rounded-xl bg-stone-100" />;

function Row({ id, loan, me }: { id: number; loan: Loan; me?: string }) {
  const role = same(loan.borrower, me) ? "borçlu" : same(loan.guarantor, me) ? "kefil" : "";
  return (
    <Link href={`/kredi/${id}`} className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-3 hover:border-stone-400">
      <div>
        <div className="font-medium">#{id} · {mon(loan.principal)} MON · {loan.installments} taksit</div>
        <div className="text-xs text-stone-500">{short(loan.borrower)}{role && ` · sen ${role}sin`}</div>
      </div>
      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs">{STATUS[loan.status]}</span>
    </Link>
  );
}
