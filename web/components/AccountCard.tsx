"use client";
import { useEffect, useState } from "react";
import { exportKey, ensureKey, importKey, useAccount } from "@/lib/account";
import { addrUrl } from "@/lib/chain";
import { mon, short, type Profile } from "@/lib/kefalet";
import { Skeleton } from "./ui";

export function AccountCard({ balance, profile, premiumBps }: { balance?: bigint; profile?: Profile; premiumBps?: number }) {
  const acc = useAccount();
  const [open, setOpen] = useState<"" | "export" | "import">("");
  const [input, setInput] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => { ensureKey(); }, []);
  if (!acc) return <Skeleton className="h-64" />;

  return (
    <AccountSummary
      address={acc.address}
      balance={balance}
      profile={profile}
      premiumBps={premiumBps}
      onCopy={() => { navigator.clipboard?.writeText(acc.address); setMsg("Adres kopyalandı"); }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-quiet" aria-expanded={open === "export"} onClick={() => setOpen(open === "export" ? "" : "export")}>Anahtarı dışa aktar</button>
        <button className="btn-quiet" aria-expanded={open === "import"} onClick={() => setOpen(open === "import" ? "" : "import")}>Anahtar içe aktar</button>
        <span className="text-small text-text-2" role="status">{msg}</span>
      </div>
      {open === "export" && (
        <div className="note note-bad mt-3">
          <p>Bu anahtar paranın tamamıdır. Kimseyle paylaşma. Tarayıcı verisini silersen kilitli teminata bu anahtar olmadan ulaşamazsın; bir yere yaz.</p>
          <code className="hex mt-2 block break-all text-cap text-text">{exportKey()}</code>
        </div>
      )}
      {open === "import" && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const ok = importKey(input);
            setMsg(ok ? "Hesap değişti" : "Anahtar geçersiz");
            if (ok) { setInput(""); setOpen(""); }
          }}
        >
          <input className="field hex min-w-0 flex-1 text-small" name="private-key" aria-label="Özel anahtar" placeholder="0x… özel anahtar" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" spellCheck={false} />
          <button className="btn" type="submit">Kullan</button>
        </form>
      )}
      <p className="mt-3 text-cap text-text-3">Mevcut hesap <span className="hex">{short(acc.address)}</span>. İçe aktarırsan bu hesabın yerine geçer.</p>
    </AccountSummary>
  );
}

export function AccountSummary({ address, balance, profile, premiumBps, onCopy, children }: {
  address: string; balance?: bigint; profile?: Profile; premiumBps?: number; onCopy?: () => void; children?: React.ReactNode;
}) {
  return (
    <section className="panel" aria-label="Cüzdan ve itibar">
      <div className="flex items-start justify-between gap-3 p-6 pb-5">
        <div className="min-w-0">
          <h2 className="text-body font-medium text-text-2">Cüzdanın <span className="text-small font-normal text-text-3">bu tarayıcıda</span></h2>
          <a className="hex mt-2 block break-all text-small text-text underline decoration-line-strong underline-offset-4 hover:decoration-text-2" href={addrUrl(address)} target="_blank" rel="noreferrer" translate="no">{address}</a>
        </div>
        {onCopy && <button className="btn-quiet shrink-0" onClick={onCopy}>Kopyala</button>}
      </div>

      <dl className="grid grid-cols-3 border-y border-line">
        <Figure k="İtibar" v={profile ? String(profile.rep) : undefined} big />
        <Figure k="Bakiye" v={balance === undefined ? undefined : mon(balance)} unit="MON" />
        <Figure k="Sonraki prim" v={premiumBps === undefined ? undefined : `%${premiumBps / 100}`} />
      </dl>
      <p className="px-6 pt-3 text-small text-text-3">
        {profile ? `${profile.uniqueGuarantors} farklı kefilden onay, ${profile.repaidCount} kredi ödendi` : "Sicil zincirden okunuyor…"}
      </p>

      {balance === 0n && (
        <p className="note note-warn mx-6 mt-4">
          Bakiyen sıfır, işlem gönderemezsin. Yukarıdaki adrese test MON yükle: <a className="font-medium underline underline-offset-2" href="https://blitz.devnads.com" target="_blank" rel="noreferrer">blitz.devnads.com</a>
        </p>
      )}
      <div className="p-6 pt-5">{children}</div>
    </section>
  );
}

function Figure({ k, v, unit, big }: { k: string; v?: string; unit?: string; big?: boolean }) {
  return (
    <div className="min-w-0 border-l border-line px-4 py-4 first:border-l-0 sm:px-6">
      <dt className="text-small text-text-3">{k}</dt>
      <dd className={`num mt-1 break-words ${big && v !== undefined ? "text-head font-medium" : "text-body sm:text-lead"} ${v === undefined ? "text-text-3" : "text-text"}`}>
        {v ?? "–"}{v !== undefined && unit && <span className="ml-1 text-cap text-text-3">{unit}</span>}
      </dd>
    </div>
  );
}
