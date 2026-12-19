---
tags: [video, teslim]
---
# VIDEO SENARYOSU — ≤90 sn ekran kaydı

Kural: slayt yok; proje gerçekten çalışırken ekran kaydı. Videolar teslim sırasıyla oynar. Başlıktaki iddia canlı çalışmalı. Bitmeyeni dürüstçe söyle. Fikir: **___**

## Çekim listesi
| Süre | Ekranda | Söylenen (insan dili, ezber/AI kalıbı yok) |
|---|---|---|
| 0-10 sn | Uygulamanın açılış ekranı | Problem tek cümle: "___ kişi ___ yüzünden ___ yaşıyor." |
| 10-60 sn | Gerçek akış: giriş ( ___ ), ana aksiyon, **tx→onay ms sayacı**, MonadVision tx linki açılır, kontrat adresi görünür | Ne yaptığını kısa anlat; sayaçtaki ms'yi sesli oku: "___ ms'de onaylandı". En az 1 gerçek tx, mümkünse 2-3 art arda |
| 60-75 sn | Sayaç/log + MonadVision | Neden zincir: "___ sunucuda olsaydı ___'a güvenmek gerekirdi." Neden Monad: ölçülmüş sayı ___ ms / ___ gas / ___ tx/sn ([[03_TESTNET_LOG]]) |
| 75-90 sn | Kullanıcı/yaratıcı kazanç ekranı, sonra README/repo adresi | Kim kullanır: ___ . Kullanıcı ___ kazanır, yaratıcı ___ kazanır. Bitmeyen: ___ . Repo + kontrat adresi |

**Toplam kontrol:** 10 + 50 + 15 + 15 = 90 sn; hedef 85 sn (5 sn pay). Söylenen metin ≈ 190-210 kelime üstüne çıkmasın.

## Çekim ön koşulları (15:30 kontrol)
- [ ] Kod dondu, `main` güncel, çalışan sürüm yerelde/canlıda açık
- [ ] Relayer bakiyesi >= 10 MON (`03_TESTNET_LOG` tablosu)
- [ ] Cüzdan/kullanıcı temiz durumda (ilk kullanım akışı gösterilecekse yeni hesap/passkey)
- [ ] Gerçek tx: sahte/hardcode sonuç yok; RPC canlı (yedek: Ankr)
- [ ] Telefon mu masaüstü mü karar verildi (web app; masaüstü tarayıcı kaydı en güvenlisi, telefon istenirse yansıtma)
- [ ] Kontrat adresi + MonadVision sekmesi önceden açık
- [ ] Bildirimler kapalı, tarayıcı yer imleri/kişisel sekmeler gizli, `.env`/anahtar ekranda yok

## Kayıt ayarları
OBS veya Windows Game Bar; 1920x1080, 30 fps, MP4; mikrofon testi 10 sn; tek parça kayıt (kurgu gerekirse yalnız baş/son kırp). Ses anlatım yeterli; altyazı opsiyonel (ses zayıfsa ekle). En fazla 3 deneme, sonra yedeğe geç.

## Yedek plan
- RPC çökerse: Ankr RPC'ye geç; olmazsa **gün içinde önceden kaydedilmiş başarılı akışı** kullan ve videoda "kayıt anında RPC yavaştı, bu çekim ___ saatinde yapıldı" diye dürüstçe söyle (honest pitch).
- 15:50'ye kadar tatmin edici kayıt yoksa en iyi önceki kaydı yükle; 16:15'ten sonra yeni çekim yok.
- Teslim sırası demo sırasıdır: video hazır olunca erken yükle, 16:30'a bırakma.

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
