import { encodeFunctionData, keccak256, type Address, type Hex } from "viem";
import type { PrivateKeyAccount } from "viem/accounts";
import { kefaletAbi } from "./abi/Kefalet";
import { monadTestnet, publicClient } from "./chain";
import { humanError, KEFALET_ADDRESS } from "./kefalet";
import { setTx } from "./txStore";

type Fn = "requestLoan" | "cancelRequest" | "fundLoan" | "payInstallment" | "repayAll" | "reportDefault" | "withdraw";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const is429 = (e: unknown) => /429|rate.?limit|too many requests/i.test(String((e as Error)?.message ?? e) + String((e as { details?: string })?.details ?? ""));
const REVERT_MSG = "İşlem zincirde geri alındı.";
const isReceiptRevert = (e: unknown) => /receipt.*revert|revert.*receipt|ReceiptRevert|execution reverted/i.test(String((e as Error)?.name ?? "") + String((e as Error)?.message ?? e));
const landed = (e: unknown) => /already known|nonce too low|already imported/i.test(String((e as Error)?.message ?? e));

// Tx'ler paralel değil sırayla gider (tek kuyruk).
let queue: Promise<unknown> = Promise.resolve();

export function sendKefalet(
  account: PrivateKeyAccount,
  label: string,
  functionName: Fn,
  args: readonly unknown[],
  value: bigint,
): Promise<{ hash: Hex; ms: number } | null> {
  const run = queue.then(() => exec(account, label, functionName, args, value));
  queue = run.catch(() => null);
  return run;
}

async function exec(account: PrivateKeyAccount, label: string, functionName: Fn, args: readonly unknown[], value: bigint) {
  if (!KEFALET_ADDRESS) { setTx({ kind: "error", label, message: "Kontrat adresi ayarlanmadı." }); return null; }
  setTx({ kind: "busy", label });
  try {
    const to: Address = KEFALET_ADDRESS;
    // estimateContractGas custom error'ı çözer (revert nedeni insan diliyle gösterilir)
    const est = await publicClient.estimateContractGas({
      address: to, abi: kefaletAbi, functionName, args, account, value,
    } as never);
    const gas = (est * 110n) / 100n; // Monad: gas_limit'e göre ücret → estimate × 1.1
    const [fees, nonce] = await Promise.all([
      publicClient.estimateFeesPerGas(),
      publicClient.getTransactionCount({ address: account.address, blockTag: "pending" }),
    ]);
    const data = encodeFunctionData({ abi: kefaletAbi, functionName, args } as never);
    const raw = await account.signTransaction({
      type: "eip1559", chainId: monadTestnet.id, to, data, value, gas, nonce,
      maxFeePerGas: fees.maxFeePerGas, maxPriorityFeePerGas: fees.maxPriorityFeePerGas,
    });
    const hash = keccak256(raw);
    const t0 = performance.now();
    // 429'da AYNI imzalı ham tx yeniden gönderilir (nonce artmaz).
    for (let i = 0; ; i++) {
      try {
        const rc = await publicClient.sendRawTransactionSync({ serializedTransaction: raw, throwOnReceiptRevert: true });
        if (rc.status === "reverted") throw new Error(REVERT_MSG);
        const ms = Math.round(performance.now() - t0);
        setTx({ kind: "done", label, ms, hash: rc.transactionHash });
        return { hash: rc.transactionHash, ms };
      } catch (e) {
        if ((e as Error)?.message === REVERT_MSG) throw e;
        if (isReceiptRevert(e)) throw new Error(REVERT_MSG);
        if (landed(e)) {
          const rc = await publicClient.waitForTransactionReceipt({ hash, timeout: 20_000 });
          if (rc.status === "reverted") throw new Error(REVERT_MSG);
          const ms = Math.round(performance.now() - t0);
          setTx({ kind: "done", label, ms, hash });
          return { hash, ms };
        }
        if (is429(e) && i < 9) {
          setTx({ kind: "busy", label, note: `Ağ yoğun, tekrar deneniyor (${i + 1})…` });
          await sleep(Math.min(8000, 700 * 1.6 ** i));
          continue;
        }
        throw e;
      }
    }
  } catch (e) {
    setTx({ kind: "error", label, message: humanError(e) });
    return null;
  }
}
