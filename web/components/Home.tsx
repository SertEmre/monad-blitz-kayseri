"use client";
import Link from "next/link";
import { useAccount } from "@/lib/account";
import { KEFALET_ADDRESS, mon, S, same, short, STATUS, loadHome, type Loan } from "@/lib/kefalet";
import { usePoll } from "@/lib/usePoll";
import { AccountCard } from "./AccountCard";
import { ErrorNote } from "./ErrorNote";
import { RequestForm } from "./RequestForm";
import { Steps } from "./Steps";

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

  const latest = mineList[0]?.loan ?? backedList[0]?.loan;
  const step: 1 | 2 | 3 = !latest ? 1 : latest.status === S.Requested ? 2 : 3;
  const outcome = latest?.status === S.Repaid ? "repaid" : latest?.status === S.Defaulted ? "defaulted" : latest?.status === S.Cancelled ? "cancelled" : undefined;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="min-w-0 space-y-8">
        <section aria-label="Özet">
          <h1 className="max-w-[22ch] text-4xl leading-[1.1] sm:text-5xl">Her taksit, bir sonraki krediyi ucuzlatır.</h1>
          <p className="mt-3 max-w-[60ch] text-muted">Kuzenine kefil ol, parası takvimle geri gelsin. Borçlu %15 teminat koyar; düzgün öderse geri alır, ödemezse teminat kefile geçer. Hepsi zincirde, saniyeler içinde.</p>
          <div className="mt-5"><Steps current={step} outcome={outcome} /></div>
        </section>

        {!KEFALET_ADDRESS && (
          <p className="rounded border border-gold bg-[#f6ecd0] p-3 text-sm text-[#4a3a0c]">
            Kontrat adresi ayarlanmadı. <code>NEXT_PUBLIC_KEFALET_ADDRESS</code> doldurulunca talepler burada görünür.
          </p>
        )}
        {error && <ErrorNote raw={error} short="Ağ yoğun, okuma birazdan tekrar denenecek." className="rounded border border-gold bg-[#f6ecd0] p-3 text-sm text-[#4a3a0c]" />}

        {acc && KEFALET_ADDRESS && <RequestForm acc={acc} balance={data?.balance} onDone={refresh} />}

        <Section title="Kefil bekleyen talepler" hint="Birine kefil olursan parayı sen verirsin; taksitler sana akar.">
          {!data ? <Skeleton /> : open.length === 0 ? <Empty>Şu an kefil bekleyen talep yok. Yukarıdan bir talep aç.</Empty> : open.map((x) => <Row key={x.id} id={x.id} loan={x.loan} me={acc?.address} />)}
        </Section>
        <Section title="Kredilerim" hint="Borçlu olduklarının.">
          {!data ? <Skeleton /> : mineList.length === 0 ? <Empty>Henüz kredin yok.</Empty> : mineList.map((x) => <Row key={x.id} id={x.id} loan={x.loan} me={acc?.address} />)}
        </Section>
        <Section title="Kefil olduklarım" hint="Parasını verdiklerin.">
          {!data ? <Skeleton /> : backedList.length === 0 ? <Empty>Henüz kimseye kefil olmadın.</Empty> : backedList.map((x) => <Row key={x.id} id={x.id} loan={x.loan} me={acc?.address} />)}
        </Section>
      </div>
      <div className="lg:sticky lg:top-6 lg:self-start"><AccountCard balance={data?.balance} profile={data?.profile} premiumBps={data?.premiumBps} /></div>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="rule-top pt-2">
        <h2 className="text-xl">{title}</h2>
        <p className="mb-3 text-sm text-muted">{hint}</p>
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  );
}
const Empty = ({ children }: { children: React.ReactNode }) => <p className="rounded border border-dashed border-[#a89f88] p-4 text-sm text-muted">{children}</p>;
const Skeleton = () => <div className="sheet h-16 animate-pulse" aria-label="Yükleniyor" />;

export function StatusTag({ status }: { status: number }) {
  const tone = status === S.Active ? "bg-seal text-white" : status === S.Repaid ? "border border-seal text-seal" : status === S.Defaulted ? "bg-stamp text-white" : "border border-[#a89f88] text-muted";
  return <span className={`shrink-0 rounded-sm px-2 py-0.5 text-xs font-semibold ${tone}`}>{STATUS[status]}</span>;
}

function Row({ id, loan, me }: { id: number; loan: Loan; me?: string }) {
  const role = same(loan.borrower, me) ? "borçlu" : same(loan.guarantor, me) ? "kefil" : "";
  return (
    <Link href={`/kredi/${id}`} className="sheet flex min-h-14 items-center justify-between gap-3 p-3 hover:border-ink">
      <div className="min-w-0">
        <div className="font-medium"><span className="num text-muted">#{id}</span> · <span className="num">{mon(loan.principal)} MON</span> · {loan.installments} taksit</div>
        <div className="num text-xs text-muted">{short(loan.borrower)}{role && <span className="font-sans"> · sen {role}sin</span>}</div>
      </div>
      <StatusTag status={loan.status} />
    </Link>
  );
}
