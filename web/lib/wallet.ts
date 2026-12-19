import { useMemo, useSyncExternalStore } from "react";
import { getAddress, toHex, type Address } from "viem";
import type { PrivateKeyAccount } from "viem/accounts";
import { useAccount } from "./account";
import { EXPLORER, monadTestnet, RPC_URLS } from "./chain";

// Cüzdan kaynağı: "metamask" (EIP-1193, gerçek hesaplar) ya da "burner" (uygulama içi anahtar, hızlı deneme).
// Seçim localStorage'da; seçim yoksa MetaMask varsa o, yoksa burner.
export type WalletMode = "metamask" | "burner";
export type Signer =
  | { mode: "burner"; address: Address; local: PrivateKeyAccount }
  | { mode: "metamask"; address: Address };

export type Eip1193 = {
  request: (a: { method: string; params?: unknown }) => Promise<unknown>;
  on?: (ev: string, fn: (...a: never[]) => void) => void;
  isMetaMask?: boolean;
  providers?: Eip1193[];
};
type Announce = CustomEvent<{ info: { rdns?: string; name?: string }; provider: Eip1193 }>;

export type WalletState = {
  mode: WalletMode;
  available: boolean; // tarayıcıda MetaMask (ya da EIP-1193 cüzdan) var mı
  address: Address | null; // bağlı MetaMask hesabı
  chainId: number | null;
  connecting: boolean;
  error: string | null;
};

const MODE_KEY = "kefalet.wallet";
const CHAIN_HEX = toHex(monadTestnet.id);
let provider: Eip1193 | null = null;
let rank = 0; // 3: EIP-6963 io.metamask · 2: window.ethereum MetaMask · 1: başka EIP-1193
let inited = false;
let raw = { address: null as Address | null, chainId: null as number | null, connecting: false, error: null as string | null };
let state: WalletState | null = null;
const subs = new Set<() => void>();

const storedMode = (): WalletMode | null => {
  const v = localStorage.getItem(MODE_KEY);
  return v === "metamask" || v === "burner" ? v : null;
};
function recompute() {
  const available = !!provider;
  const want = storedMode() ?? (available ? "metamask" : "burner");
  state = { mode: available ? want : "burner", available, ...raw };
  subs.forEach((f) => f());
}
const patch = (p: Partial<typeof raw>) => { raw = { ...raw, ...p }; recompute(); };

function adopt(p: Eip1193, r: number) {
  if (r <= rank) return;
  const first = !provider;
  provider = p;
  rank = r;
  p.on?.("accountsChanged", ((accs: string[]) => {
    if (provider !== p) return;
    const a = accs?.[0];
    patch({ address: a ? getAddress(a) : null, error: a ? null : "MetaMask bağlantısı kesildi. Devam etmek için yeniden bağlan." });
  }) as never);
  p.on?.("chainChanged", ((id: string) => { if (provider === p) patch({ chainId: parseInt(id, 16) }); }) as never);
  // Sessiz geri yükleme: daha önce izin verilmişse pencere açmadan hesabı al.
  p.request({ method: "eth_accounts" }).then((accs) => {
    const a = (accs as string[])?.[0];
    if (provider === p) patch({ address: a ? getAddress(a) : null });
  }).catch(() => {});
  p.request({ method: "eth_chainId" }).then((id) => { if (provider === p) patch({ chainId: parseInt(String(id), 16) }); }).catch(() => {});
  if (first || r > 1) recompute();
}

function init() {
  if (inited || typeof window === "undefined") return;
  inited = true;
  // Opera'nın yerleşik cüzdanı da window.ethereum'u doldurabilir: EIP-6963 ile MetaMask'ı adıyla seç.
  window.addEventListener("eip6963:announceProvider", (e) => {
    const d = (e as Announce).detail;
    if (d?.provider) adopt(d.provider, d.info?.rdns?.startsWith("io.metamask") ? 3 : 1);
  });
  window.dispatchEvent(new Event("eip6963:requestProvider"));
  const eth = (window as unknown as { ethereum?: Eip1193 }).ethereum;
  if (eth) {
    const mm = eth.providers?.find((x) => x.isMetaMask) ?? (eth.isMetaMask ? eth : null);
    adopt(mm ?? eth, mm ? 2 : 1);
  }
  window.addEventListener("storage", (e) => { if (e.key === MODE_KEY) recompute(); });
  recompute();
}

function subscribe(cb: () => void) {
  subs.add(cb);
  init();
  return () => { subs.delete(cb); };
}

/** null: sunucu / ilk hidrasyon (window'a henüz bakılmadı). */
export const useWallet = (): WalletState | null => useSyncExternalStore(subscribe, () => state, () => null);
export const getProvider = () => provider;

export function setMode(m: WalletMode) {
  localStorage.setItem(MODE_KEY, m);
  patch({ error: null });
}
export const clearWalletError = () => patch({ error: null });

/** Aktif imzalayıcı: MetaMask modunda bağlı hesap, burner modunda yerel anahtar. */
export function useSigner(): Signer | null {
  const w = useWallet();
  const acc = useAccount();
  const mode = w?.mode;
  const mmAddr = w?.address ?? null;
  return useMemo<Signer | null>(() => {
    if (mode === "metamask") return mmAddr ? { mode, address: mmAddr } : null;
    if (mode === "burner" && acc) return { mode, address: acc.address, local: acc };
    return null;
  }, [mode, mmAddr, acc]);
}

// --- hata kodları (EIP-1193) ---
export function codeOf(e: unknown): number | undefined {
  for (let x = e as { code?: unknown; cause?: unknown } | undefined, i = 0; x && i < 8; x = x.cause as typeof x, i++) {
    if (typeof x.code === "number") return x.code;
  }
  return undefined;
}
export function walletError(e: unknown): string {
  const c = codeOf(e);
  const m = String((e as Error)?.message ?? e);
  if (c === 4001 || /user rejected|user denied/i.test(m)) return "MetaMask'ta reddettin.";
  if (c === -32002 || /already pending/i.test(m)) return "MetaMask'ta bekleyen bir istek var; MetaMask penceresini açıp onu tamamla.";
  if (c === 4100) return "MetaMask bu siteye izin vermedi; yeniden bağlan.";
  return `MetaMask hatası: ${(e as { shortMessage?: string })?.shortMessage ?? m.slice(0, 120)}`;
}

/** Zincir 10143 değilse geçiş ister; MetaMask ağı tanımıyorsa (4902) ekler. */
export async function ensureChain(p: Eip1193) {
  const now = parseInt(String(await p.request({ method: "eth_chainId" })), 16);
  if (now === monadTestnet.id) return;
  try {
    await p.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CHAIN_HEX }] });
  } catch (e) {
    if (codeOf(e) !== 4902 && !/unrecognized chain|not been added|4902/i.test(String((e as Error)?.message ?? e))) throw e;
    const rpcUrls = [...new Set([RPC_URLS[0], "https://testnet-rpc.monad.xyz"])];
    await p.request({
      method: "wallet_addEthereumChain",
      params: [{ chainId: CHAIN_HEX, chainName: "Monad Testnet", nativeCurrency: { name: "MON", symbol: "MON", decimals: 18 }, rpcUrls, blockExplorerUrls: [EXPLORER] }],
    });
  }
  const after = parseInt(String(await p.request({ method: "eth_chainId" })), 16);
  patch({ chainId: after });
  if (after !== monadTestnet.id) throw new Error("MetaMask'ta Monad Testnet seçili değil. Ağı Monad Testnet yapıp tekrar dene.");
}

export async function connectMetaMask() {
  const p = provider;
  if (!p) { patch({ error: "MetaMask bulunamadı. Eklentiyi kurup sayfayı yenile ya da hızlı denemeye geç." }); return; }
  patch({ connecting: true, error: null });
  try {
    const accs = (await p.request({ method: "eth_requestAccounts" })) as string[];
    if (!accs?.[0]) throw new Error("MetaMask hesap vermedi.");
    patch({ address: getAddress(accs[0]) });
    await ensureChain(p);
  } catch (e) {
    patch({ error: /^MetaMask/.test((e as Error)?.message ?? "") ? (e as Error).message : walletError(e) });
  } finally {
    patch({ connecting: false });
  }
}

export async function switchToMonad() {
  if (!provider) return;
  try { await ensureChain(provider); patch({ error: null }); }
  catch (e) { patch({ error: /^MetaMask/.test((e as Error)?.message ?? "") ? (e as Error).message : walletError(e) }); }
}
