"use client";
import { useEffect, useState } from "react";
import { exportKey, ensureKey, importKey, useAccount } from "@/lib/account";
import { addrUrl } from "@/lib/chain";
import { mon, short, type Profile } from "@/lib/kefalet";

export function AccountCard({ balance, profile, premiumBps }: { balance?: bigint; profile?: Profile; premiumBps?: number }) {
  const acc = useAccount();
  const [open, setOpen] = useState<"" | "export" | "import">("");
  const [input, setInput] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => { ensureKey(); }, []);
  if (!acc) return <div className="sheet h-48 animate-pulse" aria-label="Cüzdan yükleniyor" />;

  return (
    <section className="sheet sheet-pad" aria-label="Cüzdan ve itibar">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base">Cüzdanın <span className="font-sans text-xs font-normal text-muted">(bu tarayıcıda)</span></h2>
          <a className="num mt-1 block break-all text-xs text-muted underline decoration-rule underline-offset-2" href={addrUrl(acc.address)} target="_blank" rel="noreferrer">{acc.address}</a>
        </div>
        <button className="btn-quiet shrink-0" onClick={() => { navigator.clipboard?.writeText(acc.address); setMsg("Kopyalandı"); }}>Kopyala</button>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3 border-t border-rule pt-4">
        <div>
          <div className="text-sm text-muted">İtibar puanı</div>
          <div className="num text-6xl font-semibold leading-none text-seal">{profile ? profile.rep : "…"}</div>
          <div className="mt-1 text-xs text-muted">{profile ? `${profile.uniqueGuarantors} farklı kefil · ${profile.repaidCount} kredi ödendi` : "okunuyor"}</div>
        </div>
        <dl className="space-y-2 text-right">
          <div><dt className="text-xs text-muted">Bakiye</dt><dd className="num text-lg font-semibold">{balance === undefined ? "…" : `${mon(balance)} MON`}</dd></div>
          <div><dt className="text-xs text-muted">Sonraki prim</dt><dd className="num text-lg font-semibold">{premiumBps === undefined ? "…" : `%${premiumBps / 100}`}</dd></div>
        </dl>
      </div>

      {balance === 0n && (
        <p className="mt-3 rounded border border-gold bg-[#f6ecd0] p-3 text-sm text-[#4a3a0c]">
          Bakiyen sıfır, işlem gönderemezsin. Yukarıdaki adrese test MON yükle: <a className="font-medium underline" href="https://blitz.devnads.com" target="_blank" rel="noreferrer">blitz.devnads.com</a>
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button className="btn-quiet" aria-expanded={open === "export"} onClick={() => setOpen(open === "export" ? "" : "export")}>Anahtarı dışa aktar</button>
        <button className="btn-quiet" aria-expanded={open === "import"} onClick={() => setOpen(open === "import" ? "" : "import")}>Anahtar içe aktar</button>
        <span className="text-xs text-muted" role="status">{msg}</span>
      </div>
      {open === "export" && (
        <div className="mt-2 rounded border border-stamp bg-[#f7e4df] p-3 text-sm">
          <p className="text-[#6b1d10]">Bu anahtar paranın tamamıdır. Kimseyle paylaşma. Tarayıcı verisini silersen kilitli teminata bu anahtar olmadan ulaşamazsın; bir yere yaz.</p>
          <code className="num mt-2 block break-all text-xs">{exportKey()}</code>
        </div>
      )}
      {open === "import" && (
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const ok = importKey(input);
            setMsg(ok ? "Hesap değişti" : "Anahtar geçersiz");
            if (ok) { setInput(""); setOpen(""); }
          }}
        >
          <input className="field num min-w-0 flex-1 text-xs" aria-label="Özel anahtar" placeholder="0x… özel anahtar" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" />
          <button className="btn" type="submit">Kullan</button>
        </form>
      )}
      <p className="mt-3 text-xs text-muted">Mevcut hesap: <span className="num">{short(acc.address)}</span>. İçe aktarırsan bu hesabın yerine geçer.</p>
    </section>
  );
}
