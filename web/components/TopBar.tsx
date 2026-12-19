"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ensureKey, exportKey, importKey } from "@/lib/account";
import { addrUrl, txUrl } from "@/lib/chain";
import { KEFALET_ADDRESS, loadHome, mon, short, type Profile } from "@/lib/kefalet";
import { usePoll } from "@/lib/usePoll";
import { clearWalletError, useSigner, useWallet } from "@/lib/wallet";
import { pickSlot, ROLE_LABEL, RoleSwitchView, useSlotInfo, type SlotInfo } from "./RoleSwitch";
import { Sheet } from "./Sheet";
import { MS_LABEL } from "./TxToast";
import { average, useLedger, type LedgerEntry } from "./txLog";
import { Mark, msFmt } from "./ui";
import { ConnectButton, useBalance, WalletSection, wrongChain } from "./Wallet";

export function TopBar() {
  const w = useWallet();
  const mm = w?.mode === "metamask";
  const signer = useSigner();
  const info = useSlotInfo(!mm);
  const mmBal = useBalance(mm ? signer?.address : undefined);
  const log = useLedger();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => { ensureKey(); }, []);
  const section = w ? <WalletSection w={w} info={info} /> : undefined;
  return (
    <>
      <TopBarView info={info} address={signer?.address} lastMs={log[0]?.ms} onOpen={() => setOpen(true)}
        roleLabel={mm ? (wrongChain(w) ? "Yanlış ağ" : signer ? "MetaMask" : "Bağlı değil") : undefined}
        balance={mm ? mmBal : undefined}
        action={mm && (!signer || wrongChain(w)) ? <ConnectButton className="btn-soft min-h-11 px-3 text-small" /> : undefined} />
      <Sheet open={open} onClose={close} label="Hesabın">
        {signer
          ? <AccountPanelLive address={signer.address} info={info} log={log} onClose={close} section={section} burner={signer.mode === "burner"} />
          : w && <AccountPanel info={info} log={log} onClose={close} section={section} />}
      </Sheet>
      {w?.error && (
        <button role="alert" className="note note-warn fixed left-3 right-3 top-16 z-30 text-left sm:left-auto sm:max-w-sm" onClick={clearWalletError}>
          {w.error}
        </button>
      )}
      {info.warn && !mm && (
        <button role="alert" className="note note-warn fixed left-3 right-3 top-16 z-30 text-left sm:left-auto sm:max-w-sm" onClick={info.dismissWarn}>
          Borçlu ve kefil adresi aynıydı; kefil hesabı yenilendi.
        </button>
      )}
    </>
  );
}

export function TopBarView({ info, address, lastMs, onOpen, roleLabel, balance, action }: {
  info: Pick<SlotInfo, "slot" | "bal">; address?: string; lastMs?: number; onOpen: () => void;
  roleLabel?: string; balance?: bigint; action?: React.ReactNode; // MetaMask modu: etiket, bakiye, bağlan düğmesi
}) {
  const bal = roleLabel !== undefined ? balance : info.slot ? info.bal[info.slot] : undefined;
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-8">
        <Link href="/" className="flex min-h-11 items-center gap-2 text-[17px] font-medium tracking-[-0.01em] text-text">
          <Mark />
          Kefalet
        </Link>
        <div className="flex min-w-0 items-center gap-2">
          <button onClick={onOpen} className="hidden min-h-11 items-center gap-2 rounded-full px-3 text-small text-text-2 transition-colors duration-150 hover:bg-surface hover:text-text sm:inline-flex" aria-label={lastMs !== undefined ? `Monad testnet, son onay ${lastMs} ms, işlem defterini aç` : "Monad testnet, işlem defterini aç"}>
            <span className="size-1.5 rounded-full bg-paid" aria-hidden />
            <span translate="no">Monad testnet</span>
            {lastMs !== undefined && <span className="hex text-accent">{msFmt.format(lastMs)} ms</span>}
          </button>
          {action}
          <button onClick={onOpen} className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-full border border-line-strong bg-surface py-1 pl-1.5 pr-3.5 transition-colors duration-150 hover:border-text-3 hover:bg-raised" aria-haspopup="dialog" aria-label="Hesabını aç">
            <Avatar address={address} />
            <span className="min-w-0 text-left leading-tight">
              <span className="block text-small font-medium text-text">{roleLabel ?? (info.slot ? ROLE_LABEL[info.slot] : "Hesap")}{lastMs !== undefined && <span className="hex ml-2 text-cap font-normal text-accent sm:hidden">{msFmt.format(lastMs)} ms</span>}</span>
              <span className="hex block truncate text-cap text-text-3">{bal !== undefined ? `${mon(bal)} MON` : address ? short(address) : "–"}</span>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

// Adresten türeyen düz, tek tonlu işaret (gradyan yok): adresin iki baytı açıklık tonunu seçer.
function Avatar({ address }: { address?: string }) {
  const n = address ? parseInt(address.slice(2, 4), 16) : 0;
  const tone = 28 + (n % 5) * 6;
  return <span className="grid size-8 shrink-0 place-items-center rounded-full text-cap font-medium text-text" style={{ background: `hsl(210 10% ${tone}%)` }} aria-hidden>{address ? address.slice(2, 4).toUpperCase() : ""}</span>;
}

function AccountPanelLive({ address, info, log, onClose, section, burner }: { address: string; info: SlotInfo; log: LedgerEntry[]; onClose: () => void; section?: React.ReactNode; burner: boolean }) {
  const { data } = usePoll(KEFALET_ADDRESS ? () => loadHome(address as `0x${string}`) : null, KEFALET_ADDRESS ? address : "", 8000);
  const [msg, setMsg] = useState("");
  const [input, setInput] = useState("");
  const [shown, setShown] = useState(false);
  return (
    <AccountPanel
      address={address} info={info} log={log} onClose={onClose} section={section}
      balance={data?.balance ?? (burner && info.slot ? info.bal[info.slot] : undefined)} profile={data?.profile} premiumBps={data?.premiumBps}
      msg={msg}
      onCopy={() => { navigator.clipboard?.writeText(address); setMsg("Adres kopyalandı"); }}
      keys={burner && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button className="btn-quiet" aria-expanded={shown} onClick={() => setShown(!shown)}>{shown ? "Anahtarı gizle" : "Anahtarı dışa aktar"}</button>
          </div>
          {shown && (
            <div className="note note-bad">
              <p>Bu anahtar paranın tamamıdır. Kimseyle paylaşma. Tarayıcı verisini silersen kilitli teminata bu anahtar olmadan ulaşamazsın; bir yere yaz.</p>
              <code className="hex mt-2 block break-all text-cap text-text">{exportKey()}</code>
            </div>
          )}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const ok = importKey(input);
              setMsg(ok ? "Hesap değişti" : "Anahtar geçersiz");
              if (ok) setInput("");
            }}
          >
            <input className="field hex min-w-0 flex-1 text-small" name="private-key" aria-label="Özel anahtar" placeholder="0x… özel anahtar" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" spellCheck={false} />
            <button className="btn-soft" type="submit">İçe aktar</button>
          </form>
          <p className="text-cap text-text-3">İçe aktarırsan şu anki {info.slot ? ROLE_LABEL[info.slot].toLowerCase() : ""} hesabının (<span className="hex">{short(address)}</span>) yerine geçer.</p>
        </div>
      )}
    />
  );
}

export function AccountPanel({ address, info, log, balance, profile, premiumBps, msg, onCopy, onClose, keys, section }: {
  address?: string; section?: React.ReactNode; info: Pick<SlotInfo, "slot" | "addr" | "bal" | "busy">; log: LedgerEntry[];
  balance?: bigint; profile?: Profile; premiumBps?: number; msg?: string; onCopy?: () => void; onClose?: () => void; keys?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-8 p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lead font-medium text-text">Hesabın</h2>
        {onClose && (
          <button className="grid size-11 place-items-center rounded-full text-text-2 transition-colors duration-150 hover:bg-raised hover:text-text" onClick={onClose} aria-label="Kapat">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          </button>
        )}
      </div>

      {section ?? (
        <section className="space-y-3" aria-label="Rol">
          <p className="text-small text-text-2">Demo için bu tarayıcıda iki hesap var. Borçlu talep açar, kefil parayı verir.</p>
          <RoleSwitchView slot={info.slot} addr={info.addr} bal={info.bal} busy={info.busy} onPick={(s) => pickSlot(s, info.slot, info.busy)} />
        </section>
      )}

      {address && <section aria-label="Cüzdan ve itibar">
        <div className="flex items-start justify-between gap-3">
          <a className="hex link min-w-0 break-all text-small" href={addrUrl(address)} target="_blank" rel="noreferrer" translate="no">{address}</a>
          {onCopy && <button className="btn-quiet min-h-9 shrink-0 px-3" onClick={onCopy}>Kopyala</button>}
        </div>
        <p className="mt-1 min-h-5 text-small text-text-2" role="status">{msg}</p>
        <dl className="mt-4 grid grid-cols-3 gap-4 rounded-card bg-bg p-4">
          <Figure k="Bakiye" v={balance === undefined ? undefined : mon(balance)} unit="MON" />
          <Figure k="İtibar" v={profile ? String(profile.rep) : undefined} />
          <Figure k="Sonraki prim" v={premiumBps === undefined ? undefined : `%${premiumBps / 100}`} />
        </dl>
        <p className="mt-3 text-small text-text-3">
          {profile ? `${profile.uniqueGuarantors} farklı kefilden onay, ${profile.repaidCount} kredi ödendi` : "Sicil zincirden okunuyor…"}
        </p>
        {balance === 0n && (
          <p className="note note-warn mt-4">
            Bakiyen sıfır, işlem gönderemezsin. Yukarıdaki adrese test MON yükle: <a className="font-medium underline underline-offset-2" href="https://blitz.devnads.com" target="_blank" rel="noreferrer">blitz.devnads.com</a>
          </p>
        )}
      </section>}

      <section aria-labelledby="defter">
        <div className="flex items-baseline justify-between gap-4">
          <h3 id="defter" className="text-body font-medium text-text">İşlem defteri</h3>
          <span className="num text-small text-text-3">{log.length ? `ort. ${msFmt.format(average(log))} ms` : ""}</span>
        </div>
        {log.length === 0 ? (
          <p className="mt-2 text-small text-text-3">Talep, kefalet, taksit ve temerrüt işlemleri onay süreleriyle burada listelenir.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {log.map((e) => (
              <li key={e.hash}>
                <a href={txUrl(e.hash)} target="_blank" rel="noreferrer" className="grid min-h-11 grid-cols-[minmax(0,1fr)_64px_68px] items-center gap-3 text-small transition-colors duration-150 hover:text-text">
                  <span className="truncate text-text-2">{e.label}{e.mode && <span className="ml-2 text-cap text-text-3" title={MS_LABEL[e.mode]}>{e.mode === "metamask" ? "MetaMask" : "hızlı"}</span>}</span>
                  <span className="h-1 overflow-hidden rounded-full bg-line" aria-hidden>
                    <span className="block h-1 origin-left rounded-full bg-text-3" style={{ transform: `scaleX(${Math.min(e.ms, 1000) / 1000})` }} />
                  </span>
                  <span className="hex text-right text-text">{msFmt.format(e.ms)} ms</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      {keys && (
        <details className="group border-t border-line pt-5">
          <summary className="flex min-h-11 items-center justify-between text-body font-medium text-text">
            Anahtar yönetimi
            <svg className="chev text-text-3" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><path d="M3.5 6 8 10.5 12.5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </summary>
          <div className="pt-3">{keys}</div>
        </details>
      )}
    </div>
  );
}

function Figure({ k, v, unit }: { k: string; v?: string; unit?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-cap text-text-3">{k}</dt>
      <dd className={`num mt-1 truncate text-lead font-medium ${v === undefined ? "text-text-3" : "text-text"}`}>
        {v ?? "–"}{v !== undefined && unit && <span className="ml-1 text-cap font-normal text-text-3">{unit}</span>}
      </dd>
    </div>
  );
}
