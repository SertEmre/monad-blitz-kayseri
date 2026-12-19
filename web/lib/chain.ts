import { createPublicClient, fallback, http } from "viem";
import { monadTestnet } from "viem/chains";

// Önce NEXT_PUBLIC_MONAD_RPC_URL (ya da resmi testnet RPC), sonra Ankr yedeği.
export const RPC_PRIMARY =
  process.env.NEXT_PUBLIC_MONAD_RPC_URL || "https://testnet-rpc.monad.xyz";
export const RPC_FALLBACK = "https://rpc.ankr.com/monad_testnet";

export const transport = fallback([http(RPC_PRIMARY), http(RPC_FALLBACK)]);

export const publicClient = createPublicClient({
  chain: monadTestnet,
  transport,
});

export { monadTestnet };
