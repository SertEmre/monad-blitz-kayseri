import "server-only";
import { createWalletClient, fallback, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { monadTestnet } from "viem/chains";

// SADECE server tarafında (api route) import edilir; client bundle'a girmez.
export const relayer = () => {
  const pk = process.env.RELAYER_PRIVATE_KEY;
  if (!pk) throw new Error("RELAYER_PRIVATE_KEY tanımlı değil");
  return createWalletClient({
    chain: monadTestnet,
    transport: fallback([
      http(
        process.env.MONAD_RPC_URL ||
          process.env.NEXT_PUBLIC_MONAD_RPC_URL ||
          "https://testnet-rpc.monad.xyz",
      ),
      http(process.env.MONAD_RPC_URL_FALLBACK || "https://rpc.ankr.com/monad_testnet"),
    ]),
    account: privateKeyToAccount(pk as `0x${string}`),
  });
};
