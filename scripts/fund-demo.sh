#!/usr/bin/env bash
# Kullanim: bash scripts/fund-demo.sh <adres1> <adres2> [miktar=1.5]
# .env icindeki PRIVATE_KEY ile iki demo adresine MON gonderir. Anahtar yazdirilmaz.
set -euo pipefail
export PATH="$HOME/.foundry/bin:$PATH"

TREASURY="0x69eDd5998e532cE382Af65f7e1815586D6AbCcaA"
MAX_AMOUNT="3"

die() { echo "HATA: $*" >&2; exit 1; }

[ $# -ge 2 ] && [ $# -le 3 ] || die "kullanim: bash scripts/fund-demo.sh <adres1> <adres2> [miktar=1.5]"
A1="$1"; A2="$2"; AMOUNT="${3:-1.5}"

lc() { printf '%s' "$1" | tr 'A-F' 'a-f'; }

check_addr() {
  local a="$1"
  [[ "$a" =~ ^0x[0-9a-fA-F]{40}$ ]] || die "gecersiz adres bicimi: $a"
  local body; body="$(lc "${a:2}")"
  local first="${body:0:1}"
  # tek karakterin tekrari (0x1111.., 0x0000.., 0xffff..) veya sifir adresi
  if [[ "$body" =~ ^(${first})+$ ]]; then die "yer tutucu/ornek adres reddedildi: $a"; fi
}

check_addr "$A1"; check_addr "$A2"
[ "$(lc "$A1")" != "$(lc "$A2")" ] || die "iki adres ayni"
[[ "$AMOUNT" =~ ^[0-9]+(\.[0-9]+)?$ ]] || die "gecersiz miktar: $AMOUNT"
awk -v a="$AMOUNT" -v m="$MAX_AMOUNT" 'BEGIN{exit !(a>0 && a<=m)}' || die "miktar 0 ile $MAX_AMOUNT MON arasinda olmali (verilen: $AMOUNT)"

[ -f ./.env ] || die ".env bulunamadi (repo kokunden calistir)"
set -a; . ./.env; set +a
: "${PRIVATE_KEY:?PRIVATE_KEY .env icinde yok}"
RPC="${MONAD_RPC_URL:?MONAD_RPC_URL .env icinde yok}"

DEPLOYER="$(cast wallet address --private-key "$PRIVATE_KEY")"
for a in "$A1" "$A2"; do
  [ "$(lc "$a")" != "$(lc "$DEPLOYER")" ] || die "deployer adresi hedef olamaz: $a"
  [ "$(lc "$a")" != "$(lc "$TREASURY")" ] || die "treasury adresi hedef olamaz: $a"
done

TOTAL="$(awk -v a="$AMOUNT" 'BEGIN{printf "%g", a*2}')"
echo "Gonderen : $DEPLOYER"
echo "Hedef 1  : $A1  <- $AMOUNT MON"
echo "Hedef 2  : $A2  <- $AMOUNT MON"
echo "Toplam   : $TOTAL MON (RPC: $RPC)"
echo "5 sn icinde baslayacak, iptal icin Ctrl+C"
sleep 5

for a in "$A1" "$A2"; do
  echo "-> $a"
  cast send "$a" --value "${AMOUNT}ether" --private-key "$PRIVATE_KEY" --rpc-url "$RPC" >/dev/null
done

echo "Bakiyeler (MON):"
for a in "$A1" "$A2"; do
  printf '%s  %s\n' "$a" "$(cast balance "$a" --ether --rpc-url "$RPC")"
done
