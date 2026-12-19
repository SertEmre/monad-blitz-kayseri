---
tags: [mimari, kefalet]
---
# MİMARİ — Kefalet (taslak v1.1, 19.12.2026 ~14:00)

> Durum: eleştirmen ajan + düzeltme turu bekliyor. `Vx` = değiştirilebilir varsayım. Sayılar bu dokümanın sözleşmesidir; üç ajan buna göre paralel çalışır.
> **Saat uyarısı:** sistem saati yazım anında **13:48**. **Kod dondurma KESİN 15:30** (kullanıcı), freeze 16:30. Kalan ~1 sa 40 dk; 14:00 kapsam kesme noktası korunur → §9 kesme planı ilk dakikadan geçerli.
> **Kesinleşenler (kullanıcı, v1.1):** V1 native MON kesin · dondurma 15:30 · kefil = parayı veren yakın (borç veren) · V3 son kararı kullanıcı verir (§6'da tek öneri + yedek).

## 1. Ürün, kullanıcılar, kazan-kazan

**Tek cümle:** Kefilin senedi zincirde: borçlu teminat koyar, tanıdığı kefil parayı kilitler, taksitler ve temerrüt kontratla işler, düzgün ödeyenin primi her kredide düşer.

Roller: **Borçlu** (küçük esnaf, öğrenci) · **Kefil** (= parayı veren yakın, yani borç veren; arayüzde adı "kefil" kalır. Borçlunun %15 teminatı kefili korur — UI bunu açıkça söyler) · **Bildiren** (vadesi geçen krediyi bildiren herhangi biri; küçük ödül alır) · **İzleyici** (canlı pano, itibar profili; yalnız okur).

| Rol | Yatırır | Kazanır | Riski |
|---|---|---|---|
| Borçlu | %15 teminat + anapara + prim (taksitle) | Bankasız anında kredi (anaparanın %98'i), teminatın %100 iadesi, itibar +1 → sonraki prim düşer | Teminatı kaybeder, itibar −2, borç kaydı herkese açık kalır |
| Kefil | Anapara (tamamı) | Anapara + prim (%2–%10), takip/tahsilat derdi yok; temerrütte teminatın %95'i | **Temerrütte ödenmemiş anaparanın büyük kısmı** (bkz. §3.9) |
| Bildiren | Yalnız gas | Teminatın %5'i (bounty) | Yok (yarış: ilk bildiren alır) |
| Protokol | Kontrat | Kurulan kefaletten %2 komisyon | — |

## 2. Durum makinesi

```
           requestLoan (borçlu, msg.value = teminat)
                     │
                 [Requested] ── cancelRequest (yalnız borçlu) ──► [Cancelled]  (teminat iade)
                     │ fundLoan (kefil ≠ borçlu; atanmış kefil varsa yalnız o; msg.value = anapara)
                     ▼
                  [Active] ── payInstallment (yalnız borçlu, her zaman; gecikmiş olsa da bildirim gelmediyse kabul)
                     │   └─ son taksit ödenince ─► [Repaid]   (teminat borçluya, itibar +1)
                     └─ reportDefault (HERKES; koşul: now > nextDueAt + GRACE) ─► [Defaulted] (teminat: %95 kefile, %5 bildirene; itibar −2)
```
- Repaid, Defaulted, Cancelled terminaldir. Talebin süresi dolmaz (borçlu iptal edebilir) — V7.
- `nextDueAt = fundedAt + (paidCount + 1) × interval`. Erken ödeme serbest; erken ödeme bir sonraki vadeyi ileri iter (vade = ödenen taksit sayısına bağlı).

## 3. Kontrat tasarımı — tek kontrat `contracts/src/Kefalet.sol`

Gerekçe: tek kontrat, tek deploy, tek verify, tek ABI. Bölme yok (CLAUDE.md §4). Solidity ^0.8.24, bağımlılık yok (OpenZeppelin gerekmez; elle `nonReentrant` bayrağı, ~10 satır).

### 3.1 Sabitler (constant, bps = 1/10000)
| Ad | Değer | Not |
|---|---|---|
| `COLLATERAL_BPS` | 1500 | %15 teminat |
| `FEE_BPS` | 200 | %2 komisyon, anaparadan (V5) |
| `BOUNTY_BPS` | 500 | teminatın %5'i bildirene |
| `PREMIUM_MAX_BPS` / `PREMIUM_MIN_BPS` / `PREMIUM_STEP_BPS` | 1000 / 200 / 200 | V4 |
| `MIN_PRINCIPAL` / `MAX_PRINCIPAL` | 0.01 ether / 100 ether | testnet ölçeği |
| `MIN_INSTALLMENTS` / `MAX_INSTALLMENTS` | 1 / 12 | V6 (UI varsayılanı 3) |
| `MIN_INTERVAL` / `MAX_INTERVAL` | 30 s / 365 days | V2 (demo 60 s) |
| `GRACE` | 10 s | block.timestamp 1 sn + saat kayması payı |
| `REP_UP` / `REP_DOWN` | +1 / −2 | V8 |
| `REP_MIN_PRINCIPAL` | 0.05 ether | bundan küçük kredi itibar kazandırmaz (sybil freni, V9) |

`immutable treasury` (constructor arg; deployer).

### 3.2 Storage
```solidity
enum Status { None, Requested, Active, Repaid, Defaulted, Cancelled }
struct Loan {
  address borrower; address guarantor; address designated; // designated=0 → herkes fonlayabilir
  uint128 principal; uint128 collateral; uint128 premium; uint128 totalDue; uint128 repaid;
  uint64 interval; uint64 createdAt; uint64 fundedAt;
  uint16 premiumBps; uint8 installments; uint8 paidCount; Status status;
}
struct Profile { int32 rep; uint32 repaidCount; uint32 defaultedCount; uint32 guaranteedCount; uint128 borrowedTotal; }
Loan[] loans;                         // id = index (0'dan)
mapping(address => Profile) profiles;
mapping(address => uint256[]) borrowerLoans; mapping(address => uint256[]) guarantorLoans;
mapping(address => uint256) pending;  // push başarısızsa çekilebilir bakiye
uint256 feesAccrued;
```

### 3.3 Fonksiyonlar (external)
```solidity
// Borçlu
function requestLoan(uint128 principal, uint8 installments, uint64 interval, address designated)
  external payable returns (uint256 id);      // msg.value == collateralFor(principal)
function cancelRequest(uint256 id) external;  // borçlu, status Requested
function payInstallment(uint256 id) external payable; // borçlu*, Active, msg.value == amountDue(id)
function repayAll(uint256 id) external payable;       // borçlu*, Active, msg.value == totalDue - repaid
// Kefil
function fundLoan(uint256 id) external payable;       // Requested, msg.sender != borrower, designated kontrolü, msg.value == principal
// Herkes
function reportDefault(uint256 id) external;          // Active, block.timestamp > nextDueAt(id) + GRACE
function withdraw() external;                         // pending[msg.sender] > 0
function withdrawFees() external;                     // yalnız treasury
// View (UI state yalnız buradan; getLogs'a dayanma)
function quote(address borrower, uint128 principal, uint8 installments)
  external view returns (uint16 premiumBps, uint128 collateral, uint128 fee, uint128 premium, uint128 totalDue, uint128 installmentAmount);
function premiumBpsFor(address borrower) public view returns (uint16);
function collateralFor(uint128 principal) public pure returns (uint128);
function getLoan(uint256 id) external view returns (Loan memory);
function getLoans(uint256 fromId, uint256 count) external view returns (Loan[] memory); // sayfa; count ≤ 50
function loanCount() external view returns (uint256);
function amountDue(uint256 id) public view returns (uint128);   // sıradaki taksit (son taksit = kalan)
function nextDueAt(uint256 id) public view returns (uint64);
function isDefaultable(uint256 id) external view returns (bool);
function profileOf(address user) external view returns (Profile memory);
function loansOfBorrower(address) external view returns (uint256[] memory);
function loansOfGuarantor(address) external view returns (uint256[] memory);
function pending(address) external view returns (uint256); // public mapping getter
```
\* `payInstallment`/`repayAll` başkası adına ödemeyi kabul edelim mi? **Öneri: evet, herkes ödeyebilir** (aile borcu öder; "kimin ödediği" event'te). İmza aynı kalır; yalnız `onlyBorrower` kontrolü kalkar. Eleştirmen karar versin (V10).

### 3.4 Event'ler (canlı akış)
```solidity
event LoanRequested(uint256 indexed id, address indexed borrower, address indexed designated, uint128 principal, uint128 collateral, uint16 premiumBps, uint8 installments, uint64 interval);
event LoanFunded(uint256 indexed id, address indexed guarantor, uint128 disbursed, uint128 fee, uint64 firstDueAt);
event InstallmentPaid(uint256 indexed id, address indexed payer, uint8 paidCount, uint128 amount, uint128 remaining, uint64 nextDueAt);
event LoanRepaid(uint256 indexed id, address indexed borrower, uint128 collateralReturned, int32 newRep);
event DefaultReported(uint256 indexed id, address indexed reporter, uint128 bounty, uint128 toGuarantor, uint128 outstanding, int32 newRep);
event LoanCancelled(uint256 indexed id);
event PaymentDeferred(address indexed to, uint256 amount); // push başarısız → pending
event Withdrawn(address indexed to, uint256 amount);
```

### 3.5 Hatalar
`WrongValue(uint256 expected, uint256 got)` · `BadParams()` · `WrongStatus(Status current)` · `NotBorrower()` · `NotTreasury()` · `SelfGuarantee()` · `NotDesignated(address designated)` · `NotDefaultable(uint64 defaultableAfter)` · `NothingToWithdraw()` · `TransferFailed()` (yalnız `withdraw`/`withdrawFees`'te) · `Reentrancy()` · `UnknownLoan()`.

### 3.6 İtibar ve prim (V4, V8, V9)
- `rep` int32, adrese bağlı. Repaid: `+1` (yalnız `principal ≥ REP_MIN_PRINCIPAL` ise). Defaulted: `−2` (asimetrik: güveni yıkmak kolay).
- **Prim:** `premiumBps = max(200, 1000 − 200 × max(rep, 0))` → rep 0: %10 · 1: %8 · 2: %6 · 3: %4 · ≥4: %2. Prim **talep anında** sabitlenir (`premiumBps` loan'a yazılır); sonradan itibar değişse de değişmez. Prim düz (vadeden bağımsız) — V11.
- Negatif itibar primi artırmaz (yeni adres zaten rep 0 → en pahalı fiyat; "adres değiştir" kazandırmaz). Negatif rep bir **uyarı etiketi**: UI kefile "bu kişi 1 kez temerrüde düştü" der.
- Sybil (itibar çiftçiliği): tek kişi iki adresle kendine kefil olup rep kasabilir. Maliyet: her döngüde %2 komisyon + gas; `REP_MIN_PRINCIPAL` küçük döngüleri faydasız kılar. Rep 4'e çıkmak = 4 × 0.05 MON × %2 = 0.004 MON → **testnette ucuz, açık sorun** (§10 R5).
- `msg.sender == borrower` fonlayamaz (`SelfGuarantee`). Aynı adres başka kredide kefil olabilir.

### 3.7 Para akışı
- `requestLoan`: `msg.value == collateral = principal × 1500 / 10000` (tam eşitlik; fazla/eksik `WrongValue`).
- `fundLoan`: `msg.value == principal`. `fee = principal × 200 / 10000` → `feesAccrued += fee`; borçluya `principal − fee` push. (V5: komisyon borçludan, kefil primin tamamını alır.)
- `payInstallment`: `amountDue = (paidCount == n−1) ? totalDue − repaid : ceil(totalDue / n)`; ödeme kefile push. `totalDue = principal + premium`, `premium = principal × premiumBps / 10000`. Son taksitte → Repaid, teminat borçluya push, rep +1.
- `repayAll`: kalan tutarın tamamı tek tx; aynı kapanış.
- `reportDefault`: `bounty = collateral × 500 / 10000` bildirene, `collateral − bounty` kefile; `outstanding = totalDue − repaid` event'te kalır (kontrat borcu tahsil edemez, sadece kayıt).
- **Ödeme deseni: push + düşerse pull.** Her ödeme `(bool ok,) = to.call{value: v}("")`; `ok == false` ise `pending[to] += v` + `PaymentDeferred`. Böylece kefil reddeden bir kontrat olsa bile borçlunun ödemesi bloklanmaz (yoksa kefil borçluyu zorla temerrüde düşürebilirdi). `transfer/send` yasak.
- **CEI + nonReentrant:** tüm state yazımı → sonra call. Tüm değer taşıyan fonksiyonlar `nonReentrant`.
- **Dust:** ceil taksit + "son taksit = kalan" ile toplam tam `totalDue`; kontratta artık wei kalmaz. Bps bölmelerinde aşağı yuvarlama; `bounty + toGuarantor == collateral` (çıkarma ile).
- **Kısmi ödeme yok**, fazla ödeme yok: tam tutar. Gecikmiş ama bildirilmemiş ödeme kabul, ceza yok (V12). Temerrüt sonrası ödeme yok (kayıt kapalı; borcun dışarıda kapanması off-chain — V13).

### 3.8 Güvenlik kontrol listesi (contract-agent için)
Tüm `id` erişimleri `id < loans.length` (`UnknownLoan`). uint128 taşma: MAX_PRINCIPAL 100 ether ile güvenli. `installments` 0 olamaz (bölme). `designated == borrower` → `SelfGuarantee`. `withdrawFees` CEI (`feesAccrued = 0` önce). Kontrat `receive()` yok (yanlışlıkla gönderilen MON reddedilir).

### 3.9 Kefilin kaybı — fikirle çelişki (dürüst)
Temerrütte kefilin net kaybı = `principal − alınan taksitler − 0.95 × collateral`. 10 MON, rep 0, hiç taksit ödenmeden temerrüt: kayıp **8.575 MON**. Kefil yalnız borçlu öderse kazanır; teminat kaybın ancak ~%15'ini kapatır. Başa baş temerrüt olasılığı ≈ prim / kayıp ≈ %10 / %85 ≈ **%12** (rep 0), rep 4'te ≈ %2 / %85 ≈ **%2.4**. Ayrıca borçlunun rasyonel teşviki ters: hiç ödemeden kaçarsa net +8.3 MON (9.8 − 1.5). **Ürünün gerçek teminatı sosyal bağ** (kefil borçluyu tanır, Kayseri kefalet kültürü) + kalıcı herkese açık sicil. Pitch'te "kefil kazanır" değil "kefil, tanıdığı adama kâğıtsız ve primli kefil olur; risk görünür" denmeli. Düzeltme seçeneği (eleştirmene): teminat oranı itibara göre (rep 0: %50 → rep 4: %15) — fikri değiştirdiği için kullanıcı onayı ister.

## 4. Sayılarla örnek (10 MON, 3 taksit)

| | rep 0 (prim %10) | rep 3 (prim %4) |
|---|---|---|
| Teminat (talep) | 1.5 | 1.5 |
| Komisyon (fon anında, anaparadan) | 0.2 → protokol | 0.2 |
| Borçluya giden | 9.8 | 9.8 |
| Prim / toplam borç | 1.0 / 11.0 | 0.4 / 10.4 |
| Taksit | 3.666…667 ×2 + 3.666…666 | 3.466…667 ×2 + 3.466…666 |
| **Mutlu yol** borçlu net maliyet | 1.2 (prim + komisyon), teminat 1.5 iade, rep 0→1 | 0.6, rep 3→4 |
| Kefil | +1.0 (10 → 11) | +0.4 |
| **Temerrüt (1 taksit sonrası)** kefil alır | 3.667 + 1.425 = 5.092 → kayıp 4.908 | 3.467 + 1.425 = 4.892 → kayıp 5.108 |
| Bildiren | 0.075 | 0.075 |
| Borçlu | net +4.633 nakit, rep −2, sicil: 7.333 ödenmemiş | net +4.833, rep 3→1 |

**Testnet bütçesi:** deployer 9.977 MON. Ping verisi: ~1e-7 MON/gas (base fee 100 gwei). Kefalet deploy ~1.5–2.5M gas ≈ 0.15–0.25 MON; her tx 60–150k gas ≈ 0.01 MON. Demo anaparası **0.2 MON** (≥ REP_MIN 0.05): teminat 0.03, taksit ~0.0733. Bir demo turu (mutlu + temerrüt) kilitli/dolaşan ≈ 0.8 MON, kalıcı harcama ≈ gas 0.1 + kefilin temerrüt kaybı ~0.17. 9.97 MON prova dahil yeter; **ama** CLAUDE.md "relayer ≥10 MON" kuralı karşılanmıyor → MVP'de relayer yok (§5-6), sorun kalkar. blitz.devnads.com token alınabilirse alınsın.

## 5. Monad'a özel

- **eth_sendRawTransactionSync:** tüm yazma tx'leri istemcide yerel anahtarla (mera veya burner, ikisi de viem `LocalAccount`) imzalanır (V3) → viem `walletClient.sendTransactionSync` (veya `signTransaction` + `publicClient.sendRawTransactionSync`). Tek çağrıda makbuz. Ekranda **"tx → onay: N ms"** = `performance.now()` farkı (imza sonrası → makbuz). Ölçüm `docs/03_TESTNET_LOG.md`'ye işlenir; video/README yalnız oradaki sayı.
- **Gas:** her tx `estimateGas × 1.2` (Monad `gas_limit` üzerinden keser). Sabit limit yok.
- **128 KB:** tek kontrat ~6–10 KB; sorun yok.
- **block.timestamp:** 1 sn çözünürlük; vade ölçeği ≥30 s ve `GRACE` 10 s olduğundan yeterli. UI geri sayımı istemci saatiyle değil, son blok timestamp'i + yerel delta ile.
- **Okuma:** UI state yalnız view'lardan (`getLoans`, `profileOf`, `quote`). 1 sn aralıkla polling (HTTP, `getBlockNumber` değişince yeniden oku). Canlı akış: `watchContractEvent` (poll, yalnız yeni bloklar; 100 blok sınırına takılmaz). WebSocket opsiyonel (P2), varsayılan HTTP + Ankr yedeği (mevcut `web/lib/chain.ts`).
- **Reserve balance riski:** 10 MON altındaki EOA'ların değer gönderen ardışık tx'leri Monad reserve-balance kuralıyla execution'da revert edebilir (playbook §2.4/5). **contract-agent deploy sonrası ilk iş: 0.3 MON'luk test cüzdanından art arda 3 değerli tx (teminat, taksit, taksit) gönder ve doğrula.** Revert olursa demo tutarları/cüzdan bakiyeleri buna göre ayarlanır.
- **Verify:** `forge verify-contract <ADDR> src/Kefalet.sol:Kefalet --chain 10143 --verifier sourcify --verifier-url https://sourcify-api-monad.blockvision.org/` (constructor arg: treasury).

## 6. Web mimarisi (Next.js App Router, mevcut iskelet)

**Kimlik/cüzdan (V3 — tek öneri + yedek; son karar kullanıcıda):**
Karşılaştırma (değerli tx'ler `msg.value` ister, her kullanıcının cüzdanında MON olmalı):
| Seçenek | sync + ms sayacı | Fonlama | Bugünkü entegrasyon riski | Jüri etkisi |
|---|---|---|---|---|
| (a) Tarayıcı cüzdanı (injected) | Yok (tx'i cüzdan yollar; sync makbuz/ms ölçümü kaybolur) | Kullanıcı kendi MON'u | Düşük-orta (zincir ekleme, onay pencereleri videoda yer yer) | Sıradan |
| (b) mera passkey | Var (yerel anahtar → viem hesap) | Yeni hesap 0 MON; adres gösterilip yüklenmeli | Orta-yüksek: npm `@category-labs/mera` (+ `@scure/bip32/bip39`), WebAuthn **PRF** şart; Windows Hello/Chrome'da PRF belirsiz (`PRF_UNAVAILABLE`), iCloud Keychain / 1Password / Google Password Manager destekli; localhost'ta WebAuthn çalışır, video makinesinde önceden denenmeli | Yüksek (organizatörün önerdiği araç, Face ID, seed yok, aynı passkey = aynı hesap) |
| (c) Uygulama içi burner | Var | Aynı (adres yükle) | Çok düşük (`generatePrivateKey` + localStorage) | Orta (anahtar tarayıcıda; "test hesabı" dürüstçe) |

**ÖNERİ: (b) mera birincil giriş, (c) burner yedek — aynı kod yolu.** Hesap katmanı tek arayüz: `getAccount(): LocalAccount`. Önce burner ile tüm akış (F1) çalışır; mera yalnız "hesap kaynağı" olarak eklenir (F2, ~30 dk). **Kesme kuralı:** 14:45'te mera video makinesinde PRF ile hesap üretmiyorsa atılır, burner'la çekilir; videoda "giriş: test cüzdanı" denir. Böylece mera riski çekirdek döngüyü asla bloklamaz.
**Fonlama (her iki yolda):** hesap kartında adres + "Kopyala" + bakiye. Demo hesapları blitz.devnads.com "claim tokens" ile ya da deployer'dan `cast send` ile 0.3–0.6 MON yüklenir (gerçek tx). skills.devnads.com "built-in testnet faucet" ajan aracı; uygulama içinde kullanılmaz. P2: `/api/fund` damla (yalnız zaman kalırsa).
**Gasless/relayer: MVP'de yok.** Borçlu ve kefil zaten MON gönderiyor; gas'ı da öderler. Relayer bakiyesi 10 MON kuralını sağlamıyor (deployer 9.977). `reportDefault` gas'ı bounty'den karşılanır. `/api/relay` 501 kalır.

**Sayfalar:**
| Yol | İçerik |
|---|---|
| `/` | Başlık + hesap kartı (adres, bakiye, itibar, sonraki prim) + "Kefil bekleyen talepler" (Requested) + "Canlı akış" (son event'ler, tx linki) |
| `/talep` | Form: tutar, taksit sayısı (3), aralık (60 sn / 1 gün / 1 hafta), kefil adresi (opsiyonel). Canlı `quote` önizlemesi: teminat, prim %, taksit, borçluya geçecek tutar |
| `/kredi/[id]` | Durum rozeti, taksit takvimi + geri sayım, rol bazlı tek buton: Kefil ol / Taksit öde / Tümünü öde / Temerrüt bildir / İptal. Her tx sonrası ms + MonadVision linki |
| `/profil/[adres]` | İtibar, ödenen/temerrüt sayısı, prim merdiveni (rep 0→4: %10→%2), kredi geçmişi (view) |

Veri kaynağı yalnız zincir. Sabit/sahte liste yok; boş durum metni: "Henüz talep yok."

**Ekran metinleri (Türkçe, alt satırda küçük İngilizce — jüri Monad ekibinden yabancı olabilir; maliyeti tek satır):**
1. "Senet yok, noter yok. Kefilin var." — *No paperwork. Just someone who vouches for you.*
2. "Her ödediğin taksit bir sonraki kredini ucuzlatır." — *Every installment you pay makes your next loan cheaper.*
3. "Kuzenine kefil ol, parası takvimle geri gelsin." — *Back your cousin. Get paid back on schedule.*

## 7. 90 sn video akışı

Kurulum: iki tarayıcı penceresi yan yana (sol **Borçlu**, sağ **Kefil**; ayrı profil = ayrı anahtar), üçüncü küçük sekme **Bildiren**. Kayıttan ~3 dk önce **Kredi #B** hazırlanır: 0.2 MON, 1 taksit, aralık 60 s, fonlanmış, ödenmemiş → kayıtta vadesi geçmiş olur (gerçek, önceden hazırlanmış; videoda söylenir).

| Süre | Ekran | Zincir kanıtı |
|---|---|---|
| 0–8 | Ana sayfa başlığı | Problem cümlesi |
| 8–22 | Sol: 0.2 MON talep, kefil = sağ adres; teminat 0.03 | tx ms + hash |
| 22–36 | Sağ: talep canlı akışta belirir → "Kefil ol" → sol bakiye +0.196 | ms, geri sayım başlar |
| 36–52 | Sol: 3 taksiti art arda öde (erken ödeme) → Repaid, teminat iade, itibar 0→1, sonraki prim %10→%8 | 3 tx ms, profil |
| 52–66 | Bildiren: Kredi #B "vadesi 40 sn geçti" → Temerrüt bildir → teminat kefile, rep −2 | ms + MonadVision |
| 66–82 | MonadVision'da verified kontrat adresi | Neden zincir/Monad: ölçülmüş ms (03_TESTNET_LOG) |
| 82–90 | Profil sayfası | Kim kazanır + bitmeyen (dürüst) |

Taksit aralığını canlı beklemek 90 sn'ye sığmaz; bu yüzden mutlu yolda **erken ödeme**, temerrütte **önceden kurulmuş kredi** kullanılır (iki seçim de gerçek kontrat davranışı).

## 8. Görev bölümü ve sözleşme

**Arayüz akışı:** ABI tek yoldan: `forge build` → `npx tsx scripts/export-abi.ts Kefalet <adres>` → `web/lib/contracts.ts` (`contracts.Kefalet`). Adres env: `NEXT_PUBLIC_KEFALET_ADDRESS` (varsa `contracts.ts`'teki adresi ezer). Frontend ABI'yi elle yazmaz.

| Paket | Ajan | İş | Kabul ölçütü |
|---|---|---|---|
| C0 (20 dk) | contract-agent (hesap2) | §3 imzaları + event + error ile derlenen **stub** `Kefalet.sol` (gövdeler `revert`), `export-abi` sıfır adresle → commit | `forge build` yeşil, `web/lib/contracts.ts` içinde Kefalet ABI |
| C1 | contract-agent | Gövdeler + testler (aşağıda) | `forge test` yeşil, ≥ listede her madde |
| C2 | contract-agent | Deploy (`forge script`, estimateGas×1.2), Sourcify verify, export-abi gerçek adresle, reserve-balance denemesi (§5), `03_TESTNET_LOG` | Adres + verify exact_match + 3 ölçüm satırı |
| F1 | frontend-agent (hesap3) | C0 ABI ile 4 sayfa, `getAccount(): LocalAccount` soyutlaması (önce burner), `sendTransactionSync` + ms sayacı, polling, canlı akış | `npm run build` yeşil; anvil yok → C2 adresiyle testnette mutlu yol elle |
| F2 | frontend-agent | mera hesap kaynağı (14:45'e kadar; tutmazsa burner) | Passkey ile hesap açılıyor ya da atıldığı yazıldı |
| Q1 | qa-pitch-agent (agy2) | `scripts/e2e.ts` (viem, 3 burner: mutlu yol + 1 taksit/30 s krediyle temerrüt), README (problem, 3 soru, adres, ölçüm, Disclosed Earlier Work, bilinen sınırlar), `VIDEO_SENARYOSU.md` doldur | e2e testnette yeşil, README tam |

**Paralel başlama:** C0 ile F1 aynı anda (F1 ilk 20 dk sayfa iskeleti + metin; ABI gelince bağlar). Q1 README + senaryo hemen; e2e C2 sonrası.

**Forge testleri:** mutlu yol (bakiyeler kuruşu kuruşuna, rep +1, teminat iade) · repayAll · temerrüt (bounty+kefil payı = teminat, rep −2, outstanding) · erken bildirim reddi (`NotDefaultable`, sınır: `nextDueAt+GRACE` anı ret, +1 s kabul) · gecikmiş-bildirilmemiş ödeme kabul · `WrongValue` (eksik/fazla) · `SelfGuarantee` · `NotDesignated` · yanlış statüde her fonksiyon · iptal + teminat iade · prim formülü rep 0..5 ve negatif rep · `REP_MIN_PRINCIPAL` altı rep artmaz · reddeden kefil kontratı → `pending` + `withdraw` · reentrancy saldırgan kontratı · fuzz: (principal, n) için `sum(taksitler) == totalDue` ve kontrat bakiyesi kapanışta `== feesAccrued + pending toplamı` · `withdrawFees` yalnız treasury.

**Zaman planı (gerçek saat 13:50'den; dondurma 15:30):**
| Saat | İş |
|---|---|
| 13:50–14:05 | Eleştirmen + düzeltme v2; paralelde C0 stub + F1 iskelet + Q1 README başlar |
| **14:00** | Kapsam kesme kontrolü: §9 madde 1-2 şimdiden kesilmiş say (mera yalnız F2 süre kalırsa) |
| 14:05–14:40 | C1 gövde+test · F1 sayfalar (C0 ABI ile) · Q1 README/senaryo |
| 14:40–14:55 | C2 deploy+verify+export+reserve-balance denemesi · F1 testnete bağlanır · F2 mera denemesi (14:45 kes/tut) |
| 14:55–15:20 | Uçtan uca elle + e2e, hata düzeltme, ölçümler 03_TESTNET_LOG |
| 15:20–15:30 | Kredi #B hazırlığı, prova · **15:30 KOD DONDURMA** |
| 15:30–16:15 | 90 sn kayıt (≤3 deneme), repo public + push, form · 16:15–16:30 tampon · **16:30 freeze** |

## 9. Kapsam kesme (öncelik sırasıyla atılır)
Çekirdek döngü = talep → fonla → taksit öde → Repaid + itibar, ms sayacıyla, testnette. 14:40'ta C1 yeşil değilse veya 15:05'te çekirdek UI çalışmıyorsa:
1. mera (F2) → yalnız burner.
2. `/profil` sayfası (14:00 kontrolünde zaten kesilmiş sayılır; süre kalırsa eklenir) → itibar ana sayfadaki hesap kartında.
3. Canlı akış (event) → yalnız view polling.
4. `designated` kefil, `repayAll`, `withdraw`/`pending` UI (kontratta kalır, UI yok).
5. Temerrüt videoda UI yerine `e2e.ts` çıktısı + MonadVision (kontratta kalır; asla kesilmez çünkü "itibar düşer" iddiası pitch'te).
Asla kesilmez: kontrat testleri, verify, ms sayacı, README Disclosed Earlier Work.

## 10. Riskler, açık sorular, varsayımlar

**En büyük riskler**
- **R1 Zaman:** ~1 sa 40 dk (15:30 dondurma), 3 ajan, sıfırdan kontrat + 4 sayfa. Kesme planı ilk dakikadan.
- **R2 Ekonomik tutarlılık (§3.9):** kefil temerrütte büyük kayıp; borçlunun kaçma teşviki pozitif. Jüri "kefil neden yapsın?" diye sorar. Cevap: sosyal bağ + sicil; dürüstçe söylenmeli.
- **R3 Reserve balance:** <10 MON cüzdanlardan ardışık değerli tx revert riski (§5) — deploy sonrası ilk deneme.
- **R4 Orijinallik:** Union Finance (sosyal "vouch" kredisi), Goldfinch, Aave kredi delegasyonu benzer. Fark: tanıdık-kefil + itibarla düşen fiyat + Kayseri kefalet çerçevesi; yine de "taze fikir" puanı orta.
- **R5 Sybil itibar çiftçiliği** testnette ucuz; prodüksiyonda REP_MIN_PRINCIPAL ve kimlik (passkey/mera ≠ insan kanıtı) gerekir.
- **R6 Hedef kullanıcı çelişkisi:** "banka kredisi alamayan esnaf" MON ile borçlanır; gerçek kullanım stabilcoin ister. V1 kesin native MON (organizatör testnet MON dağıtıyor, test stablecoin yok); stabilcoin gelecek işi olarak söylenir.
- **R8 Rol modeli:** kefil burada borç veren; klasik kefalette kefil yalnız borçlu ödemezse öder (alternatif: kefil teminat kilitler, borç veren üçüncü kişi) — MVP'de seçilmedi, jüri sorarsa tek cümle.
- **R9 mera entegrasyonu:** PRF desteği cihaz/tarayıcıya bağlı, yeni hesap 0 MON → fonlama adımı videoya sığmalı (önceden fonlanmış passkey hesabı).
- **R7** Düz prim 60 sn vadede "yıllık faiz" olarak absürt görünür; demo ölçeği olduğu söylenmeli.

**Açık sorular (eleştirmen/kullanıcı):** başkası adına ödeme (V10)? teminat itibara göre mi (§3.9)? talep süresi dolsun mu (V7)? temerrüt sonrası geç ödeme ile itibar onarımı (V13)?

**Varsayımlar:** V1 native MON (KESİN) · V2 kredi başına aralık, demo 60 s, `block.timestamp` · V3 öneri: mera birincil + burner yedek (aynı `LocalAccount` yolu), relayer yok — son karar kullanıcıda · V4 prim `max(2%, 10% − 2%×rep)`, talepte sabitlenir, kefile gider · V5 %2 komisyon anaparadan, fon anında, borçlu öder · V6 taksit sayısı 1–12, UI 3, eşit taksit + son kalan · V7 talep süresiz, borçlu iptal eder · V8 rep +1/−2 · V9 REP_MIN_PRINCIPAL 0.05 · V10 herkes taksit ödeyebilir · V11 düz prim · V12 gecikme cezası yok, GRACE 10 s · V13 temerrüt terminal, borç yalnız kayıt · V14 bounty teminatın %5'i.

**Jüri öz-değerlendirmesi**
| Kriter | Tahmin | Gerekçe / zayıf yer |
|---|---|---|
| 3 kapı | geçer | Etkinlikte yazıldı (commit geçmişi), verified kontrat, iddia (taksit+temerrüt+itibar) canlı. Temerrüt önceden kurulmuş krediyle → videoda söylenmeli |
| Execution 24 | 3.5–4/5 | Tek kontrat, gerçek tx; risk zaman |
| On-chain 20 | 4/5 | Emanet + otomatik tazminat + değiştirilemez sicil güven gerektirir; ama "Monad hızı şart" zayıf: herhangi bir L2'de de çalışır, hız UX katkısı |
| Problem 16 | 3/5 | Kültürel çıpa güçlü; MON/kripto ile borçlanan esnaf gerçekçi değil (R6), kefil ekonomisi (R2) |
| Özgünlük 12 | 3/5 | Union Finance benzeri (R4); yerel çerçeve + itibar fiyatlaması farkı |
| Sunum 8 | 4/5 | İki pencere + ms sayacı net |

Kaynak (mera): https://docs.monad.xyz/guides/mera · https://mera.category.xyz/getting-started/

Bağlantılar: [[00_DASHBOARD]] · [[01_MIMARI_VE_AJANLAR]] · [[VIDEO_SENARYOSU]] · [[03_TESTNET_LOG]] · [[MONAD_PLAYBOOK]]
