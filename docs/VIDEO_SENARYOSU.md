---
tags: [video, teslim]
---
# VIDEO SENARYOSU — Kefalet, ≤90 sn ekran kaydı

Kural: slayt yok; gerçekten çalışan uygulamanın ekran kaydı. Başlıktaki iddia canlı çalışmalı (honest pitch kapısı). Bitmeyeni dürüstçe söyle. Fikir: **Kefalet** — tanıdığın kefil olur, teminat ve taksit kontratta, sicil herkese açık.

**Demo kurulumu:** iki tarayıcı penceresi yan yana, ayrı profil, yalnız `localhost:3000`. Sol = **Borçlu**, sağ = **Kefil**. Anapara 0.5 MON, 3 taksit. Rakamlar (prim %10): teminat 0.075 · komisyon 0.01 · borçluya 0.49 · toplam borç 0.55 · taksit ≈0.1833.

## Çekim listesi (hedef 86 sn)
| Süre | Ekran | Söylenen (Türkçe konuşma) | Altyazı önerisi (EN) |
|---|---|---|---|
| 0-8 | Sol pencere, açılış: "Senet yok, noter yok. Kefilin var." | "Bizde küçük para hâlâ tanıdığa güvenle çıkar. Ama senet yok, sicil yok; düzgün ödeyenin de bir kazancı yok. Kefalet bunu kontrata taşıyor." | Small loans between people who know each other. No paper, no record. |
| 8-24 | Sol: tutar 0.5, 3 taksit, kefil adresi = sağ pencerenin adresi; canlı teklif (teminat 0.075, prim %10); "Kredi iste". Sonra "makbuz: N ms" + tx hash | "Borçlu yarım MON istiyor, yüzde on beş teminatını kontrata kilitliyor. Makbuz: *<ms>* milisaniye." *(ekrandaki sayıyı oku)* | Borrower locks 15% collateral. Receipt: `<ms>` ms. |
| 24-40 | Sağ: talep listesinde kredi → borçlunun sicil kartı (itibar, temerrüt, farklı kefil) → "Kefil ol ve parayı ver" → makbuz ms. Sol: bakiye +0.49, taksit takvimi + geri sayım | "Kefil önce borçlunun sicilini görüyor, sonra parayı veriyor. Borçlunun eline anında geçiyor, takvim kontratta çalışıyor." | The guarantor sees the borrower's record first, then funds. |
| 40-54 | Sol: "Tümünü öde" (tek tx) → Repaid, teminat iade, itibar 0→1, "sonraki prim %10 → %8" | "Borçlu hepsini öde diyor: teminat geri, itibar bir artıyor, bir sonraki kredi yüzde sekiz oluyor." | Paid in full: collateral back, reputation +1, next premium 10% → 8%. |
| 54-68 | Sağ: önceden hazırlanmış Kredi #B ("vadesi geçmiş") → sicil kartı → "Temerrüt bildir" → makbuz ms; teminat kefile gitti, borçlunun itibarı −2, sicilde kırmızı temerrüt | "Bu kredi çekimden önce açıldı, vadesi geçti, ödenmedi. Kefil bildiriyor, teminat otomatik kefile gidiyor, borçlunun sicili kalıcı kırmızı." | Loan B was set up before recording. Default → collateral to guarantor, permanent mark. |
| 68-76 | MonadVision'da doğrulanmış kontrat (adres okunur, 6-8 sn) | "Kontrat Monad testnet'te, adresi ekranda ve repoda." | Verified on Monad Testnet. |
| 76-86 | Kefil/borçlu ekranına dön, sonra repo adresi | "Neden zincir: teminat ve sicil bir şirketin veritabanında olsaydı herkes o şirkete güvenmek zorunda kalırdı. Monad'da işlemler ucuz, makbuz ekranda anında. Kısa sınır: borçlu kaçarsa kefil anaparanın çoğunu kaybeder; bu testnet prototipi." | Escrow + record can't live in a company database. Honest limit: a guarantor can lose most of the principal. |

**Süre toplamı:** 8+16+16+14+14+8+10 = 86 sn; 4 sn pay. Söylenen metin ≈ 185 kelime; üstüne çıkma. "Neden Monad" cümlesine ölçülmüş sayı konur: `<ms>` = `03_TESTNET_LOG` tablosundaki makbuz ölçümü (ekranda görünen ms ile aynı sıradan olmalı); ölçülmemişse sayı söylenmez, yalnız ekrandaki okunur.

**İddia sınırı (honest pitch):**
- "Kefil kazanır" demeyiz; "borçlu öderse kazanır" deriz. Temerrütte kefilin kaybı vardır, sınır cümlesi videoda söylenir.
- "Kesinleşti/finalized" demeyiz; "makbuz: N ms / bloğa girdi" deriz.
- "Sybil'e dayanıklı", "banka yerine geçer", "gerçek kullanıcılar" demeyiz. Testnet, yerel cüzdan, 0.5 MON.
- #B'nin önceden hazırlandığı söylenir (vade beklemek 90 sn'ye sığmaz). Sicil kartı ve temerrüt gerçek zincir verisidir, mock yok.
- Henüz yok, söyle: stabilcoin, mera/passkey girişi, cüzdan anahtarı tarayıcıda.

## Kayıt öncesi hazırlık listesi
Kontrat adresi (`0xa3f50a261E836B8572833429469203c4fCd00bC9`) ve `NEXT_PUBLIC_KEFALET_ADDRESS` ayarlı, kontrat 15:30'dan beri donmuş; `web` gerçek adrese bağlı.
- [ ] **İki cüzdan (burner):** Borçlu A ≈ **0.3 MON** (teminat 0.075 + tümünü öde 0.55 − gelen 0.49 + gas payı; #B için de ayrı aşağıda). Kefil K ≈ **1.2 MON** (iki kredi × 0.5 = 1.0 + gas). Kaynak: deployer (mimari §4 bütçesi; deploy-sonrası fonlama betiği). Gas ≈ 0.01 MON/tx.
- [ ] **Kredi #B hazırlığı:** ayrı borçlu cüzdanı B ≈ **0.15 MON** (teminat 0.075 + gas); 0.5 MON, **1 taksit, aralık 60 sn**, kefil = K. Talep + fon işlemlerini **kayıttan en az 10 dk önce** yap; kayıt sırasında vade + grace (`max(10 sn, interval/10)` = 10 sn) çoktan geçmiş olur (≈70 sn sonra bildirilebilir). `isDefaultable` true olduğunu ekranda önceden gör.
- [ ] A'nın itibarı 0 olmalı (yeni cüzdan) → "%10 → %8" gösterilebilsin. K ile A arasında önceden Repaid kredi yok.
- [ ] Anahtarlar içe aktarılmış, her pencere ayrı tarayıcı profilinde; localStorage temizlenmeyecek (temizlenirse teminat kilitlenir). Anahtar ekranda görünmesin ("dışa aktar" açılmasın).
- [ ] Aralık seçimi **60 sn** (demo için); #B dışında A'nın kredisi "Tümünü öde" ile kapanır, vade beklenmez.
- [ ] RPC sağlıklı: önce tek bir deneme tx; 429 çıkıyorsa Ankr'a geç (`NEXT_PUBLIC_RPC_URLS`). İki pencerenin polling'i ≈2-3 rps.
- [ ] MonadVision'da kontrat sekmesi açık, doğrulanmış (Sourcify) görünüyor.
- [ ] Bildirimler kapalı, yer imleri/kişisel sekmeler gizli, `.env` ekranda yok; 1920x1080, 30 fps, mikrofon testi 10 sn.
- [ ] Prova: A akışını (talep→fon→tümünü öde) bir kez yeniden çalıştır; sonra gerçek kayıt için taze A hesabı (itibar 0) gerekir. Bu yüzden iki A hesabı hazırla: A1 prova, A2 kayıt.
- [ ] `docs/03_TESTNET_LOG.md`'den makbuz ms ölçümünü ve `<ms>` sayısını tekrar kontrol et.

## Yedek plan
- **RPC 429/yavaş:** istemci Ankr'a düşer; olmazsa RPC listesini elle Ankr yap, sayfayı yenile, tek deneme tx at. Ekranda "makbuz" 2-3 sn sürebilir; sayıyı olduğu gibi oku.
- **Canlı akış kırılırsa:** gün içinde önceden kaydedilmiş başarılı çekimi kullan ve videoda dürüstçe söyle: "Bu çekim <saat>'te alındı, kayıt anında RPC yavaştı." Yeni mock yok.
- **#B temerrüt bildirimi geçmezse:** `isDefaultable` false ise vade+10 sn dolmamıştır, bekle; revert `NotDefaultable` → süre yazıyor. #B bozulursa A akışı + önceden kaydedilmiş temerrüt klibi.
- **Tutarlı kural:** 15:50'ye kadar iyi kayıt yoksa en iyi önceki kaydı yükle; 16:15'ten sonra yeni çekim yok. Teslim sırası demo sırasıdır: erken yükle.

## Kayıt ayarları
OBS veya Windows Game Bar; 1920x1080, 30 fps, MP4; tek parça (yalnız baş/son kırp); ses anlatım yeterli, altyazı EN kısa (yukarıdaki sütun) ses zayıfsa; en fazla 3 deneme.

## README "Disclosed Earlier Work" taslağı (İngilizce, hazır metin)
```markdown
## Disclosed Earlier Work

The following was created the night before the event and contains **no product logic**; it is only scaffolding:

- `d72c2a6` – project rules, agent definitions, docs/Obsidian boards
- `9f1bd10` – Foundry + Next.js + viem boilerplate skeleton
- `09327da` – `Ping`, a trivial test contract deployed to Monad Testnet and verified on Sourcify (`0xe8c83Ff336f02ef5CecC15f27476d23e4c0dB201`) to check the toolchain and RPC

Everything else — the product contract(s), the web app, the relayer and the demo — was written during Monad Blitz Kayseri on 19 Dec 2026. Standard open-source libraries (viem, Next.js, Foundry, etc.) are used as dependencies.
```

Bağlantılar: [[00_DASHBOARD]] · [[02_GOREV_PANOSU]] · [[03_TESTNET_LOG]]
