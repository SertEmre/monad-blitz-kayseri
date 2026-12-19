---
tags: [dashboard, merkez]
---
# 00 DASHBOARD — Monad Blitz Kayseri v2

> **Tema:** Consumer Applications on Monad · **Tarih:** 19.12.2026 (PDF; playbook'taki 20.12 yanlış) · **Tek kişi** · **Kesin teslim 16:30** (blitz.devnads.com)
> **Puan:** %80 jüri (5 alan, 1-5 → 0-100) + %20 topluluk oyu. Jüri: Execution %24 · On-chain/Monad fit %20 · Problem & Promise %16 · Özgünlük %12 · Sunum %8.
> **Kural:** Organizatör + kullanıcı kuralları playbook ile çelişirse bu dosya geçerli.

## Hızlı bağlantılar
- [[MONAD_PLAYBOOK]] — Monad teknik bilgisi, fikir havuzu
- [[01_MIMARI_VE_AJANLAR]] — mimari, ajanlar, karar günlüğü
- [[02_GOREV_PANOSU]] — Kanban
- [[03_TESTNET_LOG]] — adresler, tx hash, ms/gas ölçümleri
- [[VIDEO_SENARYOSU]] — 90 sn çekim listesi + README "Disclosed Earlier Work" taslağı

## Resmi kurallar (organizatör açılış sunumu + kullanıcı notu; playbook'u ezer)
1. **Zaman/teslim:** kesin freeze **16:30** (blitz.devnads.com; token, teslim ve oylama da burada). Hedef kod dondurma **en geç 15:30**; 15:30-16:15 video çekimi + teslim. Teslim sırası = demo sırası, videolar teslim sırasıyla oynar.
2. **Teslim paketi:** public GitHub repo + Monad Testnet kontrat adresi (kodlu) + **en çok 90 sn ekran kaydı** (projenin gerçekten çalışması). **Slayt/pitch deck yok.** Kontrat adresi videoda gösterilir.
3. **Build it here:** iş etkinlikte yazılır, commit geçmişi bunu gösterir. Önceki işi açıkça belirt; standart kütüphaneler serbest. Dün gece boilerplate: commit `d72c2a6`, `9f1bd10`, `09327da` + Ping `0xe8c83Ff336f02ef5CecC15f27476d23e4c0dB201` → README'de **"Disclosed Earlier Work"** (taslak: [[VIDEO_SENARYOSU]]).
4. **3 kapı (hepsi geçilmeli, yarıdan fazla jüri "hayır" derse sıralanmazsın):** (a) etkinlikte yapıldı, (b) Monad testnet'te kodlu kontrat, (c) **Honest pitch: başlıktaki iddia gerçekten çalışıyor**.
5. **Puan:** Execution %24 (demoda ne kadarı gerçekten çalışıyor; mock/sahte veri yok) · On-chain necessity/Monad fit %20 (zincir doğruluk için şart, sadece ödeme rayı değil) · Problem & Promise %16 (net kullanıcı, bugünden sonra da sürer; 2 ay sonra kullanılabilir) · Özgünlük %12 (şablon değil taze fikir) · Sunum %8 (net demo, bitmeyeni dürüstçe söyle) · Topluluk %20 (en çok oy alana göre ölçeklenir). Eşitlikte: Execution, sonra On-chain fit.
6. **Ürün kararları (kullanıcı):** web app; hem kullanıcı hem yaratıcı kazanan finansal mekanik; arayüzdeki ilk metinler sade, özgün, insan dili (AI şablonu gibi değil).
7. **Hazır araçlar:** `eth_sendRawTransactionSync` (tam makbuz senkron; PDF: 0.6 sn vs 1.7 sn), **mera** (Category Labs, ücretsiz passkey hesabı: Face ID/Touch ID, cüzdan/seed yok), **x402** (ücretsiz facilitator `https://x402-facilitator.molandak.org`, rehber docs.monad.xyz/guides/x402-guide), 128 KB kontrat, Monad API Hub (USDC ile istek başına ödeme), skills.devnads.com. Diğer: Viem 2.40+, Monad Foundry.
8. **Ödül:** 1. 1000 USD · 2. 600 USD · 3. 400 USD.

## Zaman planı (yenilendi, kesin teslim 16:30)
| Saat | İş | Durum |
|---|---|---|
| şimdi (~11:40) - 12:15 | **Fikir kilidi**: 5 soruluk filtre + 3 jüri sorusu; araç seçimi (sync / mera / x402) | [ ] |
| 12:15 - 13:15 | Kontrat + test + deploy + Sourcify (öğleden hemen sonra testnet'te adres) | [ ] |
| 13:00 - 15:30 | Web: giriş, tek ana aksiyon, relayer, tx→onay ms sayacı (paralel, kontrat adresi gelince bağlanır) | [ ] |
| **14:00 kesme** | Çekirdek döngü (gerçek tx, ekranda sonuç) çalışmıyorsa kapsam kes, yeni özellik yok | [ ] |
| 14:30 - 15:30 | `e2e.ts` (kesildi — canlı demo UI üzerinden, tx hash'leri README'de), ölçüm, telefon/masaüstü testi, README, Vercel (opsiyonel, aşağıya bak) | [ ] |
| **15:30 KOD DONDURMA** | Bu saatten sonra yalnız hata düzeltmesi; yeni özellik/refactor yok | [ ] |
| 15:30 - 15:50 | Video çekim ön koşul kontrolü, prova 1-2 | [ ] |
| 15:50 - 16:15 | 90 sn kayıt (≤3 deneme), repo push, formu doldur | [ ] |
| 16:15 - 16:30 | Tampon: yükleme/form hatası | [ ] |
| **16:30 FREEZE** | blitz.devnads.com teslim kapanır | [ ] |

**Kesme saati gerekçesi:** eski plan 15:30'da kesiyordu, ama artık 15:30 *dondurma*. Çekirdek döngü 14:00'te çalışmıyorsa geriye 1.5 saat kalır: test, README ve sağlam bir çekim için bu bile dar. Demo 90 sn ve tek akış; kapsam küçük tutulur.

## Ajan durumları
| Ajan | Hesap | Alan | Durum | Son çıktı |
|---|---|---|---|---|
| Şef (claude-ana) | ana | koordinasyon, docs | hazır | — |
| contract-agent | hesap2 | `/contracts` | hazır | iskelet kuruldu |
| frontend-agent | hesap3 | `/web` | hazır | iskelet kuruldu |
| qa-pitch-agent | agy2 | `scripts/e2e.ts`, README, `docs/VIDEO_SENARYOSU.md` | hazır (şimdilik yalnız okuma) | — |

Detay: [[01_MIMARI_VE_AJANLAR]] · İşler: [[02_GOREV_PANOSU]]

## Fikir seçim filtresi (5 soru; biri "hayır" ise fikir elenir/küçültülür)
1. **Zincir şart mı?** Sunucuda yapılsaydı kullanıcı kime güvenmek zorunda kalırdı? (ödeme rayı yetmez)
2. **Monad hızı görünür mü?** 90 sn videoda tx→onay ms sayacıyla gösterilebilir mi (600 ms kesinlik, sync receipt)?
3. **Mock'suz 15:30'a çalışır mı?** Çekirdek döngü gerçek tx ile; sahte veri/hardcode yok.
4. **Kim, 2 ay sonra?** Adı konmuş kullanıcı tipi + bugün nasıl çözüyor + neden yine gelir.
5. **Kullanıcı ve yaratıcı nasıl kazanır?** Para/değer akışı iki tarafa da somut (x402 ödemesi, pay, ödül havuzu vb.).

## 3 jüri sorusu → puan kriteri eşlemesi (kodlamadan önce doldur; cevap yoksa fikri ele)
- **Neden zincirde?** → *On-chain necessity (%20)*. X'i sunucuda yapsaydım kullanıcı ___'a güvenmek zorunda kalırdı: ...
- **Neden Monad?** → *On-chain/Monad fit (%20) + Execution (%24)*. Ölçülmüş sayı (ms / gas / tx/sn / ücret): ... (kanıt: [[03_TESTNET_LOG]])
- **Kim kullanacak?** → *Problem & Promise (%16)*. Adı konmuş kişi tipi + bugün nasıl çözüyor + 2 ay sonra neden: ...
- **Kullanıcı ve yaratıcı nasıl kazanır?** (4. soru, kullanıcı şartı) → *Problem & Promise + Execution*: ...
- **Neden bu fikir şablon değil?** → *Özgünlük (%12)*: ilk ekran metni insan dilinde, tek cümle: ...

Seçilen fikir: ...

## Teslim kontrol listesi (16:30 freeze)
- [x] Public GitHub repo (GitHub 200); commit geçmişi etkinlikte yazıldığını gösteriyor
- [ ] README: problem, 3 soru cevabı, kontrat adresi (MonadVision linkli), tx hash'leri, ölçümler, çalıştırma, bilinen sınırlar, **"Disclosed Earlier Work"** bölümü
- [x] Kontrat testnet'te kodlu + Sourcify exact_match
- [ ] **≤90 sn** ekran kaydı: gerçek tx, kontrat adresi ekranda, tx→onay ms; slayt yok; bitmeyeni dürüst söyle
- [ ] Video ve repo blitz.devnads.com'a yüklendi (teslim sırası = demo sırası, bu yüzden erken teslim at)
- [ ] Başlıktaki iddia canlı çalışıyor (Honest pitch kapısı)
- [x] ~~Relayer bakiyesi ≥10 MON / rate limit~~ geçersiz: relayer yok (bkz. MIMARI v2); `.env` repoda yok
- [ ] Yedek çekim planı hazır (RPC çökerse: Ankr, önceden kaydedilmiş başarılı akış)
- [ ] İsteğe bağlı (PDF'te şart değil): Vercel canlı URL, QR; zaman kalırsa. Video yerel çalışan uygulamayla da olur.

**Eksikler:** video, canlı demo tx'leri (request/fund/repay/default), ms ölçümleri.

## Sabah teyit (PDF'ten doldurulanlar)
- [x] Teslim biçimi: repo + testnet kontrat adresi + ≤90 sn video, blitz.devnads.com, freeze 16:30
- [x] Önceden yazılmış kod: etkinlikte yapılır, önceki iş açıkça belirtilir, standart kütüphane serbest
- [x] Jüri kriterleri ve ağırlıkları: yukarıda; pitch süresi = 90 sn kayıt (canlı pitch yok)
- [ ] **PDF'te yok:** RPC URL'si ve faucet (PDF yalnız "tokens: blitz.devnads.com" diyor; yedek RPC Ankr) · [ ] "Videonuz için 6 ipucu" slaytı PDF'te yalnız başlık (içerik yok) → sözlü anlatıldıysa not al · [ ] Tema (Consumer Applications) PDF'te geçmiyor, teyit

Bağlantılar: [[MONAD_PLAYBOOK]] · [[01_MIMARI_VE_AJANLAR]] · [[02_GOREV_PANOSU]] · [[03_TESTNET_LOG]] · [[VIDEO_SENARYOSU]]
