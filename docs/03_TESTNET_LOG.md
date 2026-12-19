---
tags: [log, testnet]
---
# 03 TESTNET LOG

Ağ: Monad Testnet · chainId 10143 · Explorer: https://testnet.monadvision.com · Sourcify: https://sourcify-api-monad.blockvision.org/
Kural: yalnız ölçülmüş değer yazılır; sahne/README bu tablodan beslenir. Gas = gas_limit'e göre ücretlenir ([[MONAD_PLAYBOOK]] §2.4).

## Deploy adresleri
| Kontrat | Adres | Deploy tx hash | Explorer | Sourcify | Tarih/saat | Ajan |
|---|---|---|---|---|---|---|
| Ping | [0xe8c83Ff336f02ef5CecC15f27476d23e4c0dB201](https://testnet.monadvision.com/address/0xe8c83Ff336f02ef5CecC15f27476d23e4c0dB201) | [0x871cfe399a4584a04b3f9c7b24e76db1ed0cdeec11135006ca5312deb704695f](https://testnet.monadvision.com/tx/0x871cfe399a4584a04b3f9c7b24e76db1ed0cdeec11135006ca5312deb704695f) | [adres](https://testnet.monadvision.com/address/0xe8c83Ff336f02ef5CecC15f27476d23e4c0dB201) | doğrulandı (exact_match) | 2026-12-19, blok 89367717 | @contract-agent |
| Kefalet | [0xa3f50a261E836B8572833429469203c4fCd00bC9](https://testnet.monadvision.com/address/0xa3f50a261E836B8572833429469203c4fCd00bC9) | (broadcast/DeployKefalet.s.sol/10143/run-latest.json) | [MonadVision](https://testnet.monadvision.com/address/0xa3f50a261E836B8572833429469203c4fCd00bC9) | [exact_match](https://sourcify-api-monad.blockvision.org/v2/contract/10143/0xa3f50a261E836B8572833429469203c4fCd00bC9) | 2026-12-19 ~14:25 | @contract-agent |
| | | | | | | |

## Tx ölçümleri
| Zaman | Fonksiyon | tx hash | gas_limit | gas_used | send->receipt (ms) | Not |
|---|---|---|---|---|---|---|
| 2026-12-19 | Ping deploy | [0x871cfe399a4584a04b3f9c7b24e76db1ed0cdeec11135006ca5312deb704695f](https://testnet.monadvision.com/tx/0x871cfe399a4584a04b3f9c7b24e76db1ed0cdeec11135006ca5312deb704695f) | 140476 | 140476 | - | blok 89367717 |
| 2026-12-19 | ping() (a) | [0x9b7360cd273ddf14cead16780d0f09ae86a162593904792b1f719139d8d2a807](https://testnet.monadvision.com/tx/0x9b7360cd273ddf14cead16780d0f09ae86a162593904792b1f719139d8d2a807) | 51209 | 51209 | 1225 | blok 89367776; duvar saati: cast send süreç başlatma + gas tahmini + makbuz bekleme dahil |
| 2026-12-19 | ping() (b) | [0xfdb2e26b6a4b27b655174ea0f3f3a982ccb66526cdb2593e09af538899348329](https://testnet.monadvision.com/tx/0xfdb2e26b6a4b27b655174ea0f3f3a982ccb66526cdb2593e09af538899348329) | 34175 | 34175 | 2070 | blok 89367782; yaklaşık send(--async) -> cast receipt; cast overhead dahil |

## Relayer bakiyesi (taban 10 MON)
| Zaman | Relayer adresi | Bakiye (MON) | Not |
|---|---|---|---|
| 2026-12-19 öncesi | 0xe297BEe7CDB06DB63c8F9aFcfabb5018A0E82d58 | 10.0000 | deployer, deploy öncesi |
| 2026-12-19 sonrası | 0xe297BEe7CDB06DB63c8F9aFcfabb5018A0E82d58 | 9.9769 | deploy + 2 ping sonrası (~0.023 MON harcandı) |

## Kefalet deploy notları
- Deploy tx: [0xd26dae7629f1606fb8d73922110209f6058a86e621ae9ece7b9284e8b6614664](https://testnet.monadvision.com/tx/0xd26dae7629f1606fb8d73922110209f6058a86e621ae9ece7b9284e8b6614664) (status 0x1)
- Treasury: 0x69eDd5998e532cE382Af65f7e1815586D6AbCcaA · chain 10143 · Sourcify: exact_match.
- Public RPC testnet-rpc.monad.xyz HTTP 429 verdi (rate limit). Çalışan RPC'ler: https://rpc.ankr.com/monad_testnet (kullanılan), https://monad-testnet.drpc.org, https://monad-testnet.rpc.thirdweb.com. Web NEXT_PUBLIC_RPC_URLS ile fallback listesi kullanır.
- Reserve testi: SONUÇSUZ (429). 0.5 MON geçici cüzdanda kaldı: 0x8Be3767161200e70F8CaA6CFDD8D560E3F388986 · tx 0x5a59c7df402ed747eb701d71153234027e0acb9be334282245703d5c47230c59.

## E2E sonuçları
| Zaman | Komut | Sonuç | Hata/Not |
|---|---|---|---|
| | `npx tsx scripts/e2e.ts` | | |

Bağlantılar: [[00_DASHBOARD]] · [[01_MIMARI_VE_AJANLAR]] · [[02_GOREV_PANOSU]] · [[MONAD_PLAYBOOK]]
