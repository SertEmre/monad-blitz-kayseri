"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { parseEther } from "viem";
import { useSlot } from "@/lib/account";
import { dur, KEFALET_ADDRESS, loadHome, mon, S, same, short, ZERO, type Loan } from "@/lib/kefalet";
import { sendKefalet } from "@/lib/tx";
import { useTx } from "@/lib/txStore";
import { usePoll } from "@/lib/usePoll";
import { useSigner, useWallet } from "@/lib/wallet";
import { ErrorNote } from "./ErrorNote";
import { HeroArt } from "./HeroArt";
import { itemV, listV, T } from "./motion";
import { RequestForm } from "./RequestForm";
import { ConnectPrompt } from "./Wallet";
import { Chevron, Empty, LoanCard, Skeleton } from "./ui";

export { StatusTag } from "./ui";

export type Item = { id: number; loan: Loan };
export type Tab = "al" | "kefil" | "kredilerim";
const TABS: { id: Tab; label: string }[] = [
  { id: "al", label: "Kredi al" },
  { id: "kefil", label: "Kefil ol" },
  { id: "kredilerim", label: "Kredilerim" },
];
const isTab = (x: string | null): x is Tab => x === "al" || x === "kefil" || x === "kredilerim";

// Kefil olmak için: anapara + küçük gaz payı bakiyede olmalı.
const GAS_BUFFER = parseEther("0.01");

export function Home() {
  const acc = useSigner();
  const mode = useWallet()?.mode;
  const burnerSlot = useSlot();
  // MetaMask modunda rol yok (rol = bağlı hesap); burner'da kefil yuvası "Kefil ol"da açılır.
  const slot = mode === "burner" ? burnerSlot : null;
  const mmOff = mode === "metamask" && !acc && !!KEFALET_ADDRESS;
  const params = useSearchParams();
  const fromUrl = params.get("sekme");
  const [picked, setPicked] = useState<Tab | null>(null);
  // URL sekmeyi taşır (paylaşılabilir); yoksa role göre varsayılan: kefil hesabı "Kefil ol"da açılır.
  const tab: Tab = picked ?? (isTab(fromUrl) ? fromUrl : slot === "kefil" ? "kefil" : "al");
  const setTab = (t: Tab) => { setPicked(t); window.history.replaceState(null, "", t === "al" ? "/" : `/?sekme=${t}`); };

  const { data, error, refresh } = usePoll(
    acc && KEFALET_ADDRESS ? () => loadHome(acc.address) : null,
    acc && KEFALET_ADDRESS ? acc.address : "",
  );
  const [busyId, setBusyId] = useState<number | null>(null);
  const txBusy = useTx().kind === "busy";

  const open = data?.list.filter((x) => x.loan.status === S.Requested && !same(x.loan.borrower, acc?.address)
    && (same(x.loan.designated, ZERO) || same(x.loan.designated, acc?.address))).reverse() ?? [];
  const mineSet = new Set(data?.mine ?? []);
  const backedSet = new Set(data?.backed ?? []);
  const mine = data?.list.filter((x) => mineSet.has(x.id) || backedSet.has(x.id)).reverse() ?? [];
  // Adres yoksa okuma hiç başlamaz: iskelet yerine tasarlanmış boş durum gösterilir.
  const loading = !!acc && !!KEFALET_ADDRESS && !data;

  async function fund(x: Item) {
    if (!acc || busyId !== null || txBusy) return;
    setBusyId(x.id);
    const r = await sendKefalet(acc, "Kefil oldun", "fundLoan", [BigInt(x.id)], x.loan.principal);
    setBusyId(null);
    refresh();
    if (r) setTab("kredilerim");
  }

  return (
    <HomeView
      tab={tab} onTab={setTab} counts={{ kefil: loading ? undefined : open.length, kredilerim: loading ? undefined : mine.length }}
      notice={<>
        {!KEFALET_ADDRESS && (
          <p className="note note-warn">
            Kontrat adresi ayarlanmadı. <code className="hex">NEXT_PUBLIC_KEFALET_ADDRESS</code> doldurulunca talepler burada görünür.
          </p>
        )}
        {error && <ErrorNote raw={error} short="Ağ yoğun, okuma birazdan tekrar denenecek." className="note note-warn" />}
      </>}
      al={acc && KEFALET_ADDRESS
        ? <RequestForm acc={acc} balance={data?.balance} onDone={() => { refresh(); setTab("kredilerim"); }} />
        : mmOff ? <ConnectPrompt />
        : <Empty title="Talep formu henüz kapalı">Kontrat adresi ayarlanıp tarayıcı cüzdanı hazır olduğunda form burada açılır.</Empty>}
      kefil={mmOff ? <ConnectPrompt /> : <OpenRequests items={open} loading={loading} balance={data?.balance} busyId={busyId} txBusy={txBusy} onFund={fund} onAsk={() => setTab("al")} />}
      kredilerim={mmOff ? <ConnectPrompt /> : <MyLoans items={mine} me={acc?.address} loading={loading} onStart={() => setTab("al")} />}
    />
  );
}

export function HomeView({ tab, onTab, counts, notice, al, kefil, kredilerim }: {
  tab: Tab; onTab: (t: Tab) => void; counts: Partial<Record<Tab, number>>; notice?: React.ReactNode;
  al: React.ReactNode; kefil: React.ReactNode; kredilerim: React.ReactNode;
}) {
  const panels: Record<Tab, React.ReactNode> = { al, kefil, kredilerim };
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <motion.div className="relative" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={T.enter}>
        <HeroArt />
        <h1 className="text-[clamp(30px,4.2vw,44px)] font-medium leading-[1.08] text-text">Tanıdığın kefil olsun, borcun zincirde dursun</h1>
        <p className="mt-4 max-w-[54ch] text-body text-text-2 sm:text-lead">%15 teminatı sen koyarsın, parayı kefilin verir. Taksitler ona akar, her işlemin onay süresi milisaniyeyle ölçülür.</p>
      </motion.div>

      <div role="tablist" aria-label="Bölümler" className="mt-10 flex gap-1 border-b border-line"
        onKeyDown={(e) => {
          const i = TABS.findIndex((t) => t.id === tab);
          const n = e.key === "ArrowRight" ? (i + 1) % TABS.length : e.key === "ArrowLeft" ? (i + TABS.length - 1) % TABS.length
            : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : -1;
          if (n >= 0) { e.preventDefault(); onTab(TABS[n].id); document.getElementById(`sekme-${TABS[n].id}`)?.focus(); }
        }}>
        {TABS.map((t) => {
          const on = tab === t.id;
          return (
            <button key={t.id} id={`sekme-${t.id}`} role="tab" aria-selected={on} aria-controls="sekme-panel" tabIndex={on ? 0 : -1}
              onClick={() => onTab(t.id)}
              className={`relative -mb-px flex min-h-12 items-center gap-2 px-3 text-body transition-colors duration-150 sm:px-4 ${on ? "font-medium text-text" : "text-text-2 hover:text-text"}`}>
              {t.label}
              {counts[t.id] !== undefined && counts[t.id]! > 0 && <span className={`num text-small ${on ? "text-text-2" : "text-text-3"}`}>{counts[t.id]}</span>}
              {on && <motion.span layoutId="tab-line" transition={T.pill} className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-text" aria-hidden />}
            </button>
          );
        })}
      </div>

      {notice && <div className="mt-6 space-y-3 empty:hidden">{notice}</div>}

      <div id="sekme-panel" role="tabpanel" aria-labelledby={`sekme-${tab}`} className="mt-6">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4, transition: T.fast }} transition={T.base}>
            {panels[tab]}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* nasıl çalışır: gerçek bir sıra olduğu için numaralı; sessiz, tek satır */}
      <ol className="mt-12 grid gap-4 border-t border-line pt-6 text-small text-text-3 sm:grid-cols-3" aria-label="Nasıl çalışır">
        {["Talep açarsın, %15 teminat kilitlenir", "Kefilin parayı verir, sana geçer", "Taksitler kefile akar; ödenmezse teminat onun"].map((t, i) => (
          <li key={t} className="flex gap-3"><span className="num text-text-2">{i + 1}</span><span>{t}</span></li>
        ))}
      </ol>
    </div>
  );
}

/* Kefil ol: bekleyen talepler, kart başına tek eylem. */
export function OpenRequests({ items, loading, balance, busyId, txBusy = false, onFund, onAsk }: {
  items: Item[]; loading: boolean; balance?: bigint; busyId: number | null; txBusy?: boolean; onFund: (x: Item) => void; onAsk: () => void;
}) {
  if (loading) return <div className="space-y-3"><Skeleton className="h-[148px]" /><Skeleton className="h-[148px]" /></div>;
  if (items.length === 0) return (
    <Empty title="Kefil bekleyen talep yok" action={<button className="btn-soft" onClick={onAsk}>Kendin talep aç</button>}>
      Bir arkadaşın talep açtığında burada görünür. Kefil olursan parayı sen verirsin, taksitler sana akar.
    </Empty>
  );
  return (
    <>
      <p className="mb-4 text-small text-text-3">Kefil olursan anaparayı sen verirsin; taksitler primiyle birlikte sana döner. Ödenmezse teminat senin olur.</p>
      <motion.ul className="space-y-3" variants={listV} initial="hidden" animate="show">
        {items.map((x) => {
          const l = x.loan;
          const low = balance !== undefined && balance < l.principal + GAS_BUFFER;
          const busy = busyId !== null || txBusy;
          return (
            <motion.li key={x.id} variants={itemV} className="card p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p><span className="num text-title font-medium text-text">{mon(l.principal)}</span><span className="ml-1.5 text-small text-text-3">MON istiyor</span></p>
                  <p className="mt-1 truncate text-small text-text-3"><span className="hex">{short(l.borrower)}</span> · <span className="num">#{x.id}</span>{!same(l.designated, ZERO) && " · sana özel"}</p>
                </div>
                <Link href={`/kredi/${x.id}`} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-small text-text-2 transition-colors duration-150 hover:text-text">
                  Ayrıntı<Chevron />
                </Link>
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-4 text-small">
                <div><dt className="text-text-3">Geri dönecek</dt><dd className="num mt-0.5 text-text">{mon(l.totalDue)} MON</dd></div>
                <div><dt className="text-text-3">Taksit</dt><dd className="num mt-0.5 text-text">{l.installments} × {dur(Number(l.interval))}</dd></div>
                <div><dt className="text-text-3">Teminat</dt><dd className="num mt-0.5 text-text">{mon(l.collateral)} MON</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-small text-text-3">{low ? `Bakiyen yetersiz: ${mon(l.principal)} MON + 0,01 MON gaz payı gerekli.` : `Kazancın ${mon(l.premium)} MON prim`}</p>
                <button className="btn-soft w-full sm:w-auto" disabled={busy || low} aria-busy={busyId === x.id} onClick={() => onFund(x)}>
                  {busyId === x.id ? "Gönderiliyor…" : `Kefil ol, ${mon(l.principal)} MON ver`}
                </button>
              </div>
            </motion.li>
          );
        })}
      </motion.ul>
    </>
  );
}

/* Kredilerim: borçlu ve kefil olunan krediler tek listede, rol kartta yazar. */
export function MyLoans({ items, me, loading, onStart }: { items: Item[]; me?: string; loading: boolean; onStart: () => void }) {
  if (loading) return <div className="space-y-3"><Skeleton /><Skeleton /></div>;
  if (items.length === 0) return (
    <Empty title="Henüz kredin yok" action={<button className="btn-soft" onClick={onStart}>İlk talebini aç</button>}>
      Talep açtığında ya da birine kefil olduğunda kredi burada görünür; ödemeler ve durum ayrıntı sayfasında.
    </Empty>
  );
  return (
    <motion.ul className="space-y-3" variants={listV} initial="hidden" animate="show">
      {items.map((x) => <motion.li key={x.id} variants={itemV}><LoanCard id={x.id} loan={x.loan} me={me} /></motion.li>)}
    </motion.ul>
  );
}
