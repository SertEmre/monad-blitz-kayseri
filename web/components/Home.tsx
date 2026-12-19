"use client";
import { useAccount } from "@/lib/account";
import { KEFALET_ADDRESS, S, same, loadHome, type Loan } from "@/lib/kefalet";
import { usePoll } from "@/lib/usePoll";
import { AccountCard } from "./AccountCard";
import { ErrorNote } from "./ErrorNote";
import { RequestForm } from "./RequestForm";
import { SpeedPanel } from "./SpeedPanel";
import { Steps } from "./Steps";
import { Empty, LoanRow, Skeleton } from "./ui";

export { StatusTag } from "./ui";

type Item = { id: number; loan: Loan };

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
  // Adres yoksa okuma hiç başlamaz: iskelet yerine tasarlanmış boş durum gösterilir.
  const loading = !!acc && !!KEFALET_ADDRESS && !data;

  return (
    <HomeLayout
      intro={<Intro step={step} outcome={outcome} />}
      aside={<><SpeedPanel /><AccountCard balance={data?.balance} profile={data?.profile} premiumBps={data?.premiumBps} /></>}
    >
      {!KEFALET_ADDRESS && (
        <p className="note note-warn">
          Kontrat adresi ayarlanmadı. <code className="hex">NEXT_PUBLIC_KEFALET_ADDRESS</code> doldurulunca talepler burada görünür.
        </p>
      )}
      {error && <ErrorNote raw={error} short="Ağ yoğun, okuma birazdan tekrar denenecek." className="note note-warn" />}
      {acc && KEFALET_ADDRESS && <RequestForm acc={acc} balance={data?.balance} onDone={refresh} />}
      <LoanLists open={open} mine={mineList} backed={backedList} me={acc?.address} loading={loading} />
    </HomeLayout>
  );
}

// Masaüstü: solda eylem (tanıtım, form, listeler), sağda kanıt rayı (ms sayacı + cüzdan).
// Mobil sıra: tanıtım, ms sayacı, cüzdan, form, listeler.
export function HomeLayout({ intro, aside, children }: { intro: React.ReactNode; aside: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(400px,480px)] lg:grid-rows-[auto_1fr]">
      <div className="min-w-0 lg:col-start-1 lg:row-start-1">{intro}</div>
      <aside className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start" aria-label="Onay süresi ve cüzdan">{aside}</aside>
      <div className="min-w-0 space-y-10 lg:col-start-1 lg:row-start-2">{children}</div>
    </div>
  );
}

export function Intro({ step, outcome }: { step: 1 | 2 | 3; outcome?: "repaid" | "defaulted" | "cancelled" }) {
  return (
    <section aria-labelledby="baslik" className="flex h-full flex-col justify-between gap-10 pt-2">
      <div>
        <p className="text-body text-text-2">Kefilli mikro kredi, Monad testnet</p>
        <h1 id="baslik" className="mt-3 max-w-[18ch] text-[clamp(36px,4.4vw,60px)] font-medium leading-[1.04] text-text">
          Tanıdığın kefil olsun, borcun zincirde dursun
        </h1>
        <p className="mt-5 max-w-[58ch] text-lead text-text-2">
          Sen %15 teminat koyarsın, kefilin parayı verir. Taksitler doğrudan kefile akar; ödenmezse teminat kefile geçer. Her işlemin onay süresini milisaniyeyle görürsün.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a href="#talep" className="btn">Kredi iste</a>
          <a href="#bekleyen" className="btn-quiet min-h-11 px-4 text-body">Kefil bekleyen talepler</a>
        </div>
      </div>
      <Steps current={step} outcome={outcome} />
    </section>
  );
}

export function LoanLists({ open, mine, backed, me, loading }: { open: Item[]; mine: Item[]; backed: Item[]; me?: string; loading: boolean }) {
  return (
    <div className="space-y-10">
      <Section id="bekleyen" title="Kefil bekleyen talepler" count={loading ? undefined : open.length} hint="Kefil olursan parayı sen verirsin, taksitler sana akar.">
        {loading ? <Skeleton /> : open.length === 0
          ? <Empty title="Kefil bekleyen talep yok" action={<a href="#talep" className="btn-quiet">Talep aç</a>}>Bir arkadaşın talep açtığında burada görünür. İstersen ilk talebi sen aç.</Empty>
          : open.map((x) => <LoanRow key={x.id} id={x.id} loan={x.loan} me={me} />)}
      </Section>
      <Section title="Kredilerim" count={loading ? undefined : mine.length} hint="Borçlu olduğun krediler.">
        {loading ? <Skeleton /> : mine.length === 0
          ? <Empty title="Henüz kredin yok">Talep açtığında teminatın kilitlenir ve kredi burada bir kefil beklemeye başlar.</Empty>
          : mine.map((x) => <LoanRow key={x.id} id={x.id} loan={x.loan} me={me} />)}
      </Section>
      <Section title="Kefil olduklarım" count={loading ? undefined : backed.length} hint="Parasını verdiğin krediler.">
        {loading ? <Skeleton /> : backed.length === 0
          ? <Empty title="Henüz kimseye kefil olmadın">Bekleyen taleplerden birine kefil olduğunda taksitler cüzdanına akar.</Empty>
          : backed.map((x) => <LoanRow key={x.id} id={x.id} loan={x.loan} me={me} />)}
      </Section>
    </div>
  );
}

function Section({ id, title, count, hint, children }: { id?: string; title: string; count?: number; hint: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6" aria-labelledby={id ? `${id}-baslik` : undefined}>
      <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-line pb-3">
        <div className="min-w-0">
          <h2 id={id ? `${id}-baslik` : undefined} className="text-lead font-medium text-text">{title}</h2>
          <p className="text-small text-text-3">{hint}</p>
        </div>
        {count !== undefined && <span className="num shrink-0 text-small text-text-3">{count}</span>}
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  );
}
