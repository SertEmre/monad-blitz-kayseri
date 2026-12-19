#!/usr/bin/env bash
# Kefalet deploy + Sourcify verify + ABI export (Monad Testnet, chainId 10143).
# Kullanım (repo kökünden, Git Bash):  bash scripts/deploy-kefalet.sh
# .env (kök): PRIVATE_KEY, TREASURY_ADDRESS (deployer'dan ayrı EOA), isteğe bağlı MONAD_RPC_URL.
# Anahtar asla ekrana yazılmaz.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
export PATH="$HOME/.foundry/bin:$PATH"

if [ ! -f .env ]; then echo "HATA: kökte .env yok" >&2; exit 1; fi
set -a; . ./.env; set +a

if [ -z "${PRIVATE_KEY:-}" ]; then echo "HATA: PRIVATE_KEY boş" >&2; exit 1; fi
if [ -z "${TREASURY_ADDRESS:-}" ]; then echo "HATA: TREASURY_ADDRESS boş (.env'ye deployer'dan ayrı bir EOA yaz)" >&2; exit 1; fi

RPC="${MONAD_RPC_URL:-https://testnet-rpc.monad.xyz}"
echo "RPC: $RPC"
echo "Treasury: $TREASURY_ADDRESS"

cd contracts
forge build

SCRIPT="script/DeployKefalet.s.sol:DeployKefalet"
LATEST="broadcast/DeployKefalet.s.sol/10143/run-latest.json"
START_MARK="$(mktemp)"
# Ortak bayraklar: --slow (tx'leri sırayla, makbuz bekleyerek), gas tahmini x1.1,
# düşük CUPS ile 429'da foundry'nin kendi geri çekilmeli retry'ı.
FLAGS=(--rpc-url "$RPC" --broadcast --slow --gas-estimate-multiplier 110 --compute-units-per-second 25)

ok=0
for attempt in 1 2 3; do
  echo "--- forge script deneme $attempt"
  if [ "$attempt" -gt 1 ] && [ -f "$LATEST" ] && [ "$LATEST" -nt "$START_MARK" ]; then
    # Önceki deneme yayına başladıysa çift deploy olmasın: kaldığı yerden devam.
    extra=(--resume)
  else
    extra=()
  fi
  if forge script "$SCRIPT" "${FLAGS[@]}" "${extra[@]}"; then ok=1; break; fi
  echo "forge script başarısız (muhtemelen RPC 429); 10 sn sonra yeniden..." >&2
  sleep 10
done
rm -f "$START_MARK"
if [ "$ok" -ne 1 ]; then echo "HATA: deploy 3 denemede başarısız" >&2; exit 1; fi

ADDR="$(node -e 'const j=require(process.argv[1]);const t=j.transactions.find(x=>x.transactionType==="CREATE"&&x.contractName==="Kefalet");console.log(t.contractAddress)' "$ROOT/contracts/$LATEST")"
echo "Kefalet adresi: $ADDR"

ARGS="$(cast abi-encode "constructor(address)" "$TREASURY_ADDRESS")"
verified=0
for attempt in 1 2 3 4 5; do
  echo "--- Sourcify verify deneme $attempt"
  if forge verify-contract "$ADDR" src/Kefalet.sol:Kefalet --chain 10143 \
      --verifier sourcify --verifier-url https://sourcify-api-monad.blockvision.org/ \
      --constructor-args "$ARGS" --retries 5 --delay 10; then verified=1; break; fi
  echo "verify başarısız (429 olabilir); 15 sn sonra yeniden..." >&2
  sleep 15
done
[ "$verified" -eq 1 ] || echo "UYARI: verify başarısız; elle tekrar: forge verify-contract $ADDR src/Kefalet.sol:Kefalet --chain 10143 --verifier sourcify --verifier-url https://sourcify-api-monad.blockvision.org/ --constructor-args $ARGS" >&2

cd "$ROOT"
npx tsx scripts/export-abi.ts Kefalet "$ADDR"

echo
echo "================================================"
echo "KEFALET: $ADDR"
echo "Explorer: https://testnet.monadvision.com/address/$ADDR"
echo "web/.env.local: NEXT_PUBLIC_KEFALET_ADDRESS=$ADDR"
echo "================================================"
