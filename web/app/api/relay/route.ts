import { NextResponse } from "next/server";

// Not: Next 16 cacheComponents açıkken `export const runtime` desteklenmez; route handler varsayılan Node.js runtime.

// TODO: rate limit (IP/kullanıcı başına)
// TODO: relayer bakiyesi < 10 MON ise reddet (reserve balance kuralı)
// TODO: gas = estimateGas × 1.2 (Monad gas_limit üzerinden ücretlendirir; sabit 5M verme)
// TODO: relayer nonce'unu tek kuyrukta yönet (paralel isteklerde çakışma)
// TODO: ödeme gerekiyorsa kontratta transfer/send değil call{value:} kullan
// TODO: sendRawTransactionSync ile tek çağrıda makbuz al, ms süresini döndür
export async function POST() {
  return NextResponse.json({ error: "not implemented" }, { status: 501 });
}
