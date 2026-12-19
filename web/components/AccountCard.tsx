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
  if (!acc) return <div className="h-40 animate-pulse rounded-2xl bg-stone-100" />;

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs text-stone-500">Cüzdanın (bu tarayıcıda)</div>
          <a className="break-all font-mono text-sm underline decoration-stone-300" href={addrUrl(acc.address)} target="_blank" rel="noreferrer">{acc.address}</a>
        </div>
        <button className="btn-quiet shrink-0" onClick={() => { navigator.clipboard?.writeText(acc.address); setMsg("Kopyalandı"); }}>Kopyala</button>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <Stat k="Bakiye" v={balance === undefined ? "…" : `${mon(balance)} MON`} />
        <Stat k="İtibar" v={profile ? String(profile.rep) : "…"} sub={profile ? `${profile.uniqueGuarantors} farklı kefil` : undefined} />
        <Stat k="Sonraki prim" v={premiumBps === undefined ? "…" : `%${premiumBps / 100}`} />
      </div>
      {balance === 0n && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Bakiyen sıfır. Yukarıdaki adrese test MON yükle: <a className="underline" href="https://blitz.devnads.com" target="_blank" rel="noreferrer">blitz.devnads.com</a>
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <button className="btn-quiet" onClick={() => setOpen(open === "export" ? "" : "export")}>Anahtarı dışa aktar</button>
        <button className="btn-quiet" onClick={() => setOpen(open === "import" ? "" : "import")}>Anahtar içe aktar</button>
        <span className="self-center text-xs text-stone-500">{msg}</span>
      </div>
      {open === "export" && (
        <div className="mt-2 rounded-lg bg-red-50 p-3 text-sm">
          <p className="text-red-900">Bu anahtar paranın tamamıdır. Kimseyle paylaşma. Tarayıcı verisini silersen kilitli teminata bu anahtar olmadan ulaşamazsın; bir yere yaz.</p>
          <code className="mt-2 block break-all font-mono text-xs">{exportKey()}</code>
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
          <input className="field min-w-0 flex-1 font-mono text-xs" placeholder="0x… özel anahtar" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" />
          <button className="btn" type="submit">Kullan</button>
        </form>
      )}
      <p className="mt-2 text-xs text-stone-400">Mevcut hesap: {short(acc.address)}. İçe aktarırsan bu hesabın yerine geçer.</p>
    </section>
  );
}

function Stat({ k, v, sub }: { k: string; v: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-stone-50 p-2">
      <div className="text-[11px] text-stone-500">{k}</div>
      <div className="text-base font-semibold">{v}</div>
      {sub && <div className="text-[11px] text-stone-500">{sub}</div>}
    </div>
  );
}
