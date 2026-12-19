---
tags: [dashboard, merkez]
---
# 00 DASHBOARD — Monad Blitz Kayseri v2

> **Tema:** Consumer Applications on Monad · **Tarih:** 20.12.2026, 09:00-21:00 · **Tek kişi** · Puan: %80 jüri + %20 topluluk oyu
> **Kural:** Organizatör bilgisi playbook ile çelişirse organizatör geçerli.

## Hızlı bağlantılar
- [[MONAD_PLAYBOOK]] — Monad kuralları, fikirler, teslim listesi
- [[01_MIMARI_VE_AJANLAR]] — mimari diyagram, ajanlar, karar günlüğü
- [[02_GOREV_PANOSU]] — Kanban
- [[03_TESTNET_LOG]] — adresler, tx hash, ms/gas ölçümleri

## Zaman planı (playbook §3.5)
| Saat | İş | Durum |
|---|---|---|
| 09:00-10:00 | Workshop; RPC/faucet/teslim kuralları; fikri 3 soruyla kilitle; repo iskeleti | [ ] |
| 10:00-12:00 | Kontrat + test + deploy + verify | [ ] |
| 12:00-15:30 | Next.js: giriş, ana aksiyon, relayer, canlı pano | [ ] |
| 15:30-17:00 | E2E, Vercel deploy, telefon testi, ölçüm | [ ] |
| 17:00-18:30 | Cila, QR, README | [ ] |
| 18:30-20:00 | 2 dk pitch x3 prova, yedek video, relayer bakiyesi | [ ] |
| **15:30 kesme** | Çekirdek döngü çalışmıyorsa kapsam kes | [ ] |

## Ajan durumları
| Ajan | Hesap | Alan | Durum | Son çıktı |
|---|---|---|---|---|
| Şef (claude-ana) | ana | koordinasyon, docs | hazır | — |
| contract-agent | hesap2 | `/contracts` | hazır | iskelet kuruldu |
| frontend-agent | hesap3 | `/web` | hazır | iskelet kuruldu |
| qa-pitch-agent | agy2 | `/scripts/e2e.ts`, README, pitch | hazır | — |

Detay: [[01_MIMARI_VE_AJANLAR]] · İşler: [[02_GOREV_PANOSU]]

## 3 jüri sorusu (kodlamadan önce doldur; cevap yoksa fikri ele)
- **Neden zincirde?** X'i sunucuda yapsaydım kullanıcı ___'a güvenmek zorunda kalırdı: ...
- **Neden Monad?** Ölçülmüş sayı (ms / gas / tx/sn / ücret): ... (kanıt: [[03_TESTNET_LOG]])
- **Kim kullanacak?** Adı konmuş kişi tipi + bugün nasıl çözüyor: ...

Seçilen fikir: ...

## Teslim kontrol listesi (playbook §5)
- [ ] Public GitHub repo + README: problem, 3 soru cevabı, kontrat adresleri (MonadVision linkli), örnek tx hash'leri, ölçülmüş sayılar, çalıştırma, bilinen sınırlar
- [ ] Kontrat(lar) Sourcify'da doğrulanmış
- [ ] Canlı Vercel URL + projektörde QR
- [ ] Telefondan, giriş yapmamış biriyle uçtan uca test edildi
- [ ] Relayer bakiyesi dolu, rate limit açık, sırlar sunucu tarafında
- [ ] 2 dk pitch: 15 sn problem -> 60 sn canlı demo -> 30 sn "neden Monad" sayısı -> 15 sn kim kullanır/sonraki adım
- [ ] Wi-Fi/RPC çökerse diye 60 sn yedek ekran kaydı
- [ ] Teslim formatını (repo, video, deployment linki) sabah organizatörden teyit et

## Sabah teyit (bilinmeyenler)
- [ ] Organizatörün RPC'si (yedek: Ankr) · [ ] Faucet şartları · [ ] Önceden yazılmış kod kuralı · [ ] Jüri kriterleri ve pitch süresi

Bağlantılar: [[MONAD_PLAYBOOK]] · [[01_MIMARI_VE_AJANLAR]] · [[02_GOREV_PANOSU]] · [[03_TESTNET_LOG]]
