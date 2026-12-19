import { createPublicClient, fallback, http } from "viem";
import { monadTestnet } from "viem/chains";

// NEXT_PUBLIC_RPC_URLS: virgülle ayrılmış liste. Boşsa resmi RPC + Ankr yedeği.
// Public RPC 429 verebilir: üstel geri çekilmeyle yeniden dene, listedeki sıradakine geç.
const DEFAULT_URLS = ["https://testnet-rpc.monad.xyz", "https://rpc.ankr.com/monad_testnet"];
const fromEnv = (process.env.NEXT_PUBLIC_RPC_URLS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export const RPC_URLS = fromEnv.length ? fromEnv : DEFAULT_URLS;

export const transport = fallback(
  RPC_URLS.map((u) => http(u, { batch: { wait: 30 }, retryCount: 4, retryDelay: 700, timeout: 15_000 })),
  { retryCount: 2, retryDelay: 800 },
);

export const publicClient = createPublicClient({
  chain: monadTestnet,
  transport,
  batch: { multicall: { wait: 30 } },
});

export const EXPLORER = "https://testnet.monadvision.com";
export const txUrl = (hash: string) => `${EXPLORER}/tx/${hash}`;
export const addrUrl = (a: string) => `${EXPLORER}/address/${a}`;

export { monadTestnet };
