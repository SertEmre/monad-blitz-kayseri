import { createWalletClient, custom, encodeFunctionData, keccak256, type Address, type Hex } from "viem";
import type { PrivateKeyAccount } from "viem/accounts";
import { kefaletAbi } from "./abi/Kefalet";
import { monadTestnet, publicClient } from "./chain";
import { humanError, KEFALET_ADDRESS } from "./kefalet";
import { setTx } from "./txStore";
import { codeOf, ensureChain, getProvider, type Signer } from "./wallet";

type Fn = "requestLoan" | "cancelRequest" | "fundLoan" | "payInstallment" | "repayAll" | "reportDefault" | "withdraw";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const is429 = (e: unknown) => /429|rate.?limit|too many requests/i.test(String((e as Error)?.message ?? e) + String((e as { details?: string })?.details ?? ""));
const REVERT_MSG = "İşlem zincirde geri alındı.";
const isReceiptRevert = (e: unknown) => /receipt.*revert|revert.*receipt|ReceiptRevert|execution reverted/i.test(String((e as Error)?.name ?? "") + String((e as Error)?.message ?? e));
const landed = (e: unknown) => /already known|nonce too low|already imported/i.test(String((e as Error)?.message ?? e));

// Tx'ler paralel değil sırayla gider (tek kuyruk).
let queue: Promise<unknown> = Promise.resolve();

export function sendKefalet(
  signer: Signer,
  label: string,
  functionName: Fn,
  args: readonly unknown[],
  value: bigint,
): Promise<{ hash: Hex; ms: number } | null> {
  const run = queue.then(() => signer.mode === "metamask"
    ? execMetaMask(signer.address, label, functionName, args, value)
    : exec(signer.local, label, functionName, args, value));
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
        setTx({ kind: "done", label, ms, hash: rc.transactionHash, mode: "burner" });
        return { hash: rc.transactionHash, ms };
      } catch (e) {
        if ((e as Error)?.message === REVERT_MSG) throw e;
        if (isReceiptRevert(e)) throw new Error(REVERT_MSG);
        if (landed(e)) {
          const rc = await publicClient.waitForTransactionReceipt({ hash, timeout: 20_000 });
          if (rc.status === "reverted") throw new Error(REVERT_MSG);
          const ms = Math.round(performance.now() - t0);
          setTx({ kind: "done", label, ms, hash, mode: "burner" });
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

// --- MetaMask yolu: okuma/tahmin public RPC'den, imza + gönderim MetaMask'tan (eth_sendTransaction). ---
// ms = hash'in döndüğü an (tx ağa gönderildi) → makbuz. MetaMask onay penceresinde geçen süre sayılmaz.
const REJECT_MSG = "İşlemi MetaMask'ta reddettin, hiçbir şey gönderilmedi.";
const RECEIPT_TIMEOUT_MS = 90_000;

async function execMetaMask(from: Address, label: string, functionName: Fn, args: readonly unknown[], value: bigint) {
  if (!KEFALET_ADDRESS) { setTx({ kind: "error", label, message: "Kontrat adresi ayarlanmadı." }); return null; }
  const p = getProvider();
  if (!p) { setTx({ kind: "error", label, message: "MetaMask bulunamadı. Eklentiyi kurup sayfayı yenile." }); return null; }
  setTx({ kind: "busy", label, phase: "wallet", note: "MetaMask hazırlanıyor…" });
  let hash: Hex;
  try {
    const to: Address = KEFALET_ADDRESS;
    await ensureChain(p);
    // Önce tahmin: revert varsa MetaMask açılmadan insan diliyle gösterilir.
    const est = await publicClient.estimateContractGas({
      address: to, abi: kefaletAbi, functionName, args, account: from, value,
    } as never);
    const gas = (est * 110n) / 100n; // Monad: ücret gas_limit üzerinden → estimate × 1.1
    setTx({ kind: "busy", label, phase: "wallet", note: "MetaMask'ta işlemi onayla" });
    const wallet = createWalletClient({ chain: monadTestnet, transport: custom(p) });
    hash = await wallet.writeContract({
      account: from, chain: monadTestnet, address: to, abi: kefaletAbi, functionName, args, value, gas,
    } as never);
  } catch (e) {
    const rejected = codeOf(e) === 4001 || /user rejected|user denied/i.test(String((e as Error)?.message ?? e));
    const msg = (e as Error)?.message ?? "";
    setTx({ kind: "error", label, message: rejected ? REJECT_MSG : /^MetaMask/.test(msg) ? msg : humanError(e) });
    return null;
  }
  const t0 = performance.now();
  setTx({ kind: "busy", label, note: "Ağa gönderildi, makbuz bekleniyor…" });
  try {
    const rc = await waitReceipt(hash, label);
    if (rc.status === "reverted") throw new Error(REVERT_MSG);
    const ms = Math.round(performance.now() - t0);
    setTx({ kind: "done", label, ms, hash, mode: "metamask" });
    return { hash, ms };
  } catch (e) {
    setTx({ kind: "error", label, message: (e as Error)?.message === REVERT_MSG || /^Makbuz/.test((e as Error)?.message ?? "") ? (e as Error).message : humanError(e) });
    return null;
  }
}

// Makbuz yoklaması: 200 ms aralık; 429'da geri çekilir; 90 sn sonra vazgeçer (tx yine de zincirde olabilir).
async function waitReceipt(hash: Hex, label: string) {
  const end = performance.now() + RECEIPT_TIMEOUT_MS;
  for (let k = 0; ; ) {
    try {
      return await publicClient.getTransactionReceipt({ hash });
    } catch (e) {
      if (performance.now() > end) throw new Error(`Makbuz ${RECEIPT_TIMEOUT_MS / 1000} sn içinde gelmedi; işlemi MonadVision'da kontrol et (${hash.slice(0, 10)}…).`);
      if (is429(e)) {
        k++;
        setTx({ kind: "busy", label, note: `Ağ yoğun, makbuz tekrar soruluyor (${k})…` });
        await sleep(Math.min(4000, 400 * 1.6 ** k));
      } else {
        await sleep(200);
      }
    }
  }
}
