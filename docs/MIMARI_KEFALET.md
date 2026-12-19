---
tags: [mimari, kefalet]
---
# MİMARİ — Kefalet (v2, eleştiri sonrası, 19.12.2026 ~14:15)

> **Durum: KESİN.** §3 (kontrat ABI) ve §8 (iş paketleri) sözleşmedir; contract-agent ve frontend-agent bununla paralel başlar. Değişiklik = commit mesajında `ABI BREAK` + şefe bildirim.
> Kod dondurma **15:30**, kontrat dondurma **14:55** (gerçekleşen: deploy 14:25, `0xa3f5…0bC9`), freeze 16:30. Eleştiri: `docs/MIMARI_ELESTIRI.md` (23 bulgu).

## v2 değişiklik özeti
1. **Sybil freni:** aynı kefil–borçlu çiftinden en fazla **+1 itibar** (`repCredited` mapping); profilde `uniqueGuarantors` → UI "N farklı kefilden onay". Ek: borçlu başına **en çok 3 açık kredi** (`MAX_OPEN_LOANS`).
2. **Ödeme yetkisi netleşti:** `payInstallment`/`repayAll` **herkes** çağırabilir (event'te `payer`), kredi ve itibar borçluya yazılır. `NotBorrower` yalnız `cancelRequest`'te.
3. **GRACE** sabit değil: `grace = max(10 s, interval / 10)`.
4. **Push ödemeler gas sınırlı:** `call{value: v, gas: 50_000}`, başarısızsa `pending` (public getter) + `withdraw()`.
5. **Temerrüt kodu değişmedi; dürüst çerçeve:** kefil ekranında borçlunun itibarı, temerrüt sayısı, farklı kefil sayısı görünür. README/video: "kefil sicile bakarak seçer, temerrüt kalıcı sicil"; borçlunun kaçış kazancı "Bilinen sınırlar"da.
6. **Giriş: yalnız uygulama içi (burner) cüzdan** + anahtar içe/dışa aktarma; mera P2 (süre kalırsa). Relayer yok.
7. **Okuma:** view + `multicall` (blok değişince, 1.5 sn poll); event filtresi (`watchContractEvent`) yok; geçmiş gerekiyorsa `getLogs(son 50 blok)`.
8. **Kapsam ve demo:** demo anaparası 0.5 MON; mera, ayrı `/profil`, canlı akış paneli, Bildiren penceresi, `/api/fund` kesildi. Temerrüt kefil penceresinden. Gas çarpanı 1.1. "Kesinleşti" yerine "makbuz: N ms / bloğa girdi".

## 1. Ürün, kullanıcılar, kazan-kazan

**Tek cümle:** Kefilin senedi zincirde: borçlu teminat koyar, tanıdığı kefil parayı verir, taksit ve temerrüt kontratla işler; sicil herkese açık, düzgün ödeyenin primi düşer.

**Neden zincir (pitch'in ilk cümlesi):** para emanetin kendisi. Sunucu + veritabanı teminatı, tazminatı ve primi tutamaz; tutarsa herkes o şirkete güvenmek zorunda kalır. Kontrat bu güvenilir üçüncü kişinin yerini alır; sicil başka uygulamalarca da okunabilir (`profileOf`).

Roller: **Borçlu** (arkadaşından/kuzeninden borç alan; öğrenci, küçük esnaf) · **Kefil** (= parayı veren yakın, yani borç veren; arayüzde adı "kefil" kalır; borçlunun %15 teminatı kefili korur) · **Bildiren** (herkes bildirebilir; pratikte kefil, çünkü küçük tutarda bounty gas'ı karşılamaz).

| Rol | Yatırır | Kazanır | Riski |
|---|---|---|---|
| Borçlu | %15 teminat + anapara + prim (taksitle) | Anında kredi (anaparanın %98'i), teminatın tamamı iade, itibar +1 (yeni kefilden) → sonraki prim düşer | Teminat, itibar −2, kalıcı herkese açık temerrüt sicili |
| Kefil | Anapara | Anapara + prim (%2–%10), takip/tahsilat yok; temerrütte teminatın %95'i | Temerrütte ödenmemiş anaparanın çoğu (§3.9) |
| Bildiren | Gas | Teminatın %5'i | Yok |
| Protokol | — | Kurulan kredinin %2'si | — |

## 2. Durum makinesi

```
requestLoan (borçlu, msg.value = teminat, açık kredi < 3)
        │
   [Requested] ── cancelRequest (yalnız borçlu) ─► [Cancelled] (teminat iade)
        │ fundLoan (msg.sender ≠ borçlu; designated ≠ 0 ise yalnız o; msg.value = anapara)
        ▼
    [Active] ── payInstallment / repayAll (HERKES; gecikmiş ama bildirilmemişse kabul)
        │   └─ borç tamamlanınca ─► [Repaid] (teminat borçluya; itibar +1 yalnız bu kefilden ilk kez ve anapara ≥ 0.05)
        └─ reportDefault (HERKES; block.timestamp > nextDueAt + grace) ─► [Defaulted] (teminat %95 kefile, %5 bildirene; itibar −2)
```
- Repaid, Defaulted, Cancelled terminal. Talep süresiz (UI `createdAt` gösterir).
- `nextDueAt = fundedAt + (paidCount + 1) × interval`; erken ödeme vadeyi ileri iter. `grace = max(10, interval / 10)`.
- `openLoans` sayacı: requestLoan'da +1; Cancelled/Repaid/Defaulted'da −1.

## 3. Kontrat — tek dosya `contracts/src/Kefalet.sol` (ABI KESİN)

Solidity ^0.8.24, bağımlılık yok, elle `nonReentrant`. `receive()`/`fallback()` yok.

### 3.1 Sabitler
| Ad | Değer |
|---|---|
| `COLLATERAL_BPS` | 1500 |
| `FEE_BPS` | 200 (anaparadan, fon anında) |
| `BOUNTY_BPS` | 500 (teminattan) |
| `PREMIUM_MAX_BPS` / `PREMIUM_MIN_BPS` / `PREMIUM_STEP_BPS` | 1000 / 200 / 200 |
| `MIN_PRINCIPAL` / `MAX_PRINCIPAL` | 0.01 ether / 100 ether |
| `MIN_INSTALLMENTS` / `MAX_INSTALLMENTS` | 1 / 12 |
| `MIN_INTERVAL` / `MAX_INTERVAL` | 30 / 365 days |
| `MIN_GRACE` | 10 (saniye) |
| `REP_MIN_PRINCIPAL` | 0.05 ether |
| `MAX_OPEN_LOANS` | 3 |
| `PUSH_GAS` | 50_000 |
| `MAX_PAGE` | 50 |

`address public immutable treasury;` — constructor(address treasury_); `treasury_ == address(0)` ise `BadParams`. Treasury **deployer'dan ayrı**, Emre'nin doğrulanmış EOA'sı (deploy env `TREASURY_ADDRESS`).

### 3.2 Tipler ve storage (alan SIRASI DONMUŞ)
```solidity
enum Status { None, Requested, Active, Repaid, Defaulted, Cancelled }
struct Loan {
  address borrower; address guarantor; address designated;
  uint128 principal; uint128 collateral; uint128 premium; uint128 totalDue; uint128 repaid;
  uint64 interval; uint64 createdAt; uint64 fundedAt;
  uint16 premiumBps; uint8 installments; uint8 paidCount; Status status;
}
struct Profile {
  int32 rep; uint32 repaidCount; uint32 defaultedCount; uint32 guaranteedCount;
  uint32 uniqueGuarantors; uint32 openLoans; uint128 borrowedTotal;
}
Loan[] internal loans;
mapping(address => Profile) internal profiles;
mapping(address => uint256[]) internal borrowerLoans;
mapping(address => uint256[]) internal guarantorLoans;
mapping(address => mapping(address => bool)) public repCredited; // borrower => guarantor => itibar verildi mi
mapping(address => uint256) public pending;
uint256 public feesAccrued;
```
`guaranteedCount` kefilin profiline (fonladığı kredi sayısı), `borrowedTotal` borçluya fon anında eklenir.

### 3.3 External fonksiyonlar
```solidity
// Yazma
function requestLoan(uint128 principal, uint8 installments, uint64 interval, address designated) external payable returns (uint256 id);
    // msg.value == collateralFor(principal); designated != msg.sender; openLoans < MAX_OPEN_LOANS
function cancelRequest(uint256 id) external;                 // yalnız borçlu, Requested
function fundLoan(uint256 id) external payable;              // Requested; msg.sender != borrower; designated kontrolü; msg.value == principal
function payInstallment(uint256 id) external payable;        // herkes; Active; msg.value == amountDue(id)
function repayAll(uint256 id) external payable;              // herkes; Active; msg.value == totalDue - repaid
function reportDefault(uint256 id) external;                 // herkes; Active; block.timestamp > nextDueAt(id) + graceOf(interval)
function withdraw() external;                                // pending[msg.sender] > 0
function withdrawFees() external;                            // yalnız treasury
// Okuma
function quote(address borrower, uint128 principal, uint8 installments) external view
    returns (uint16 premiumBps, uint128 collateral, uint128 fee, uint128 premium, uint128 totalDue, uint128 installmentAmount);
function premiumBpsFor(address borrower) public view returns (uint16);
function collateralFor(uint128 principal) public pure returns (uint128);
function graceOf(uint64 interval) public pure returns (uint64);
function getLoan(uint256 id) external view returns (Loan memory);
function getLoans(uint256 fromId, uint256 count) external view returns (Loan[] memory); // count ≤ MAX_PAGE, sona taşarsa kırpılır
function loanCount() external view returns (uint256);
function amountDue(uint256 id) public view returns (uint128);   // Active değilse 0
function nextDueAt(uint256 id) public view returns (uint64);    // Active değilse 0
function isDefaultable(uint256 id) external view returns (bool);
function profileOf(address user) external view returns (Profile memory);
function loansOfBorrower(address user) external view returns (uint256[] memory);
function loansOfGuarantor(address user) external view returns (uint256[] memory);
// public getter'lar: treasury(), pending(address), feesAccrued(), repCredited(address,address), sabitler
```

### 3.4 Event'ler
```solidity
event LoanRequested(uint256 indexed id, address indexed borrower, address indexed designated, uint128 principal, uint128 collateral, uint16 premiumBps, uint8 installments, uint64 interval);
event LoanFunded(uint256 indexed id, address indexed guarantor, uint128 disbursed, uint128 fee, uint64 firstDueAt);
event InstallmentPaid(uint256 indexed id, address indexed payer, uint8 paidCount, uint128 amount, uint128 remaining, uint64 nextDueAt);
event LoanRepaid(uint256 indexed id, address indexed borrower, uint128 collateralReturned, int32 newRep, bool repGained);
event DefaultReported(uint256 indexed id, address indexed reporter, uint128 bounty, uint128 toGuarantor, uint128 outstanding, int32 newRep);
event LoanCancelled(uint256 indexed id);
event PaymentDeferred(address indexed to, uint256 amount);
event Withdrawn(address indexed to, uint256 amount);
```
`repayAll` tek `InstallmentPaid` (paidCount = installments, remaining = 0) + `LoanRepaid` yayar.

### 3.5 Hatalar
`WrongValue(uint256 expected, uint256 got)` · `BadParams()` · `WrongStatus(Status current)` · `NotBorrower()` · `NotTreasury()` · `SelfGuarantee()` · `NotDesignated(address designated)` · `NotDefaultable(uint64 defaultableAfter)` · `TooManyOpenLoans()` · `NothingToWithdraw()` · `TransferFailed()` · `Reentrancy()` · `UnknownLoan()`.

### 3.6 İtibar ve prim
- Repaid: `rep += 1` **yalnız** `principal ≥ REP_MIN_PRINCIPAL && !repCredited[borrower][guarantor]`; sonra `repCredited = true`, `uniqueGuarantors += 1`. Her durumda `repaidCount += 1`; rep artmadıysa `repGained = false`.
- Defaulted: `rep -= 2`, `defaultedCount += 1`.
- Prim: `premiumBps = max(200, 1000 − 200 × max(rep, 0))` → rep 0 %10 · 1 %8 · 2 %6 · 3 %4 · ≥4 %2. Talepte sabitlenir. Düz prim (vadeden bağımsız).
- Negatif itibar primi artırmaz (yeni adres zaten en pahalı fiyatta). Caydırıcılık **görünür sicil**: kefil fonlamadan önce itibar, temerrüt sayısı, farklı kefil sayısını görür (kullanıcı kararı).
- Sybil sınırı: rep 4 için 4 ayrı kefil adresi gerekir; adres üretmek bedava olduğundan tam çözüm değil → README "testnet, Sybil'e dayanıklı değil; farklı kefil sayısı bir sinyal".

### 3.7 Para akışı
- `requestLoan`: `msg.value == principal × 1500 / 10000`.
- `fundLoan`: `fee = principal × 200 / 10000` → `feesAccrued`; borçluya `principal − fee` push.
- `amountDue`: `paidCount == installments − 1 ? totalDue − repaid : ceilDiv(totalDue, installments)`. Ödeme kefile push. Borç tamamlanınca: Repaid, teminat borçluya push, itibar (§3.6), `openLoans −1`.
- `reportDefault`: `bounty = collateral × 500 / 10000` → msg.sender; `collateral − bounty` → kefil; `outstanding = totalDue − repaid` event'te.
- **Push:** `(bool ok,) = to.call{value: v, gas: PUSH_GAS}("")`; `!ok` → `pending[to] += v`, `PaymentDeferred`. `withdraw` ve `withdrawFees` tüm gazla call, başarısızsa `TransferFailed` revert. `transfer/send` yasak.
- **CEI + nonReentrant** tüm değer taşıyan fonksiyonlarda. Tam tutar: kısmi/fazla ödeme `WrongValue`. Gecikmiş-bildirilmemiş ödeme kabul, ceza yok. Temerrüt sonrası ödeme yok.
- **Değişmez (test):** kontrat bakiyesi == Requested/Active kredilerin teminatları + `feesAccrued` + Σ`pending`.

### 3.8 Güvenlik kontrol listesi
`id < loans.length` (`UnknownLoan`) · `installments ≥ 1` · `designated == borrower` → `SelfGuarantee` · `withdrawFees`'te önce `feesAccrued = 0` · uint128 taşma yok (MAX_PRINCIPAL 100 ether) · `getLoans` count kırpma.

### 3.9 Kefilin kaybı ve borçlunun kaçış teşviki (README "Bilinen sınırlar"a aynen)
Temerrütte kefil kaybı = `principal − alınan taksitler − 0.95 × collateral`. 10 MON, rep 0, hiç ödeme yokken: kefil **−8.575**, borçlu **+8.3** (9.8 − 1.5). Başa baş temerrüt olasılığı ≈ prim / kayıp: rep 0'da ≈ %12, rep 4'te ≈ %2.4. Ürünün gerçek teminatı sosyal bağ + kalıcı açık sicil; "kefil kazanır" yalnız borçlu öderse doğru. Videoda "kefil, sicile bakarak tanıdığına borç verir" denir.

## 4. Sayılar

**10 MON, 3 taksit** (eleştiride doğrulandı):
| | rep 0 (%10) | rep 3 (%4) |
|---|---|---|
| Teminat / komisyon / borçluya | 1.5 / 0.2 / 9.8 | 1.5 / 0.2 / 9.8 |
| Prim / toplam borç | 1.0 / 11.0 | 0.4 / 10.4 |
| Taksit | 3.666…667 ×2 + 3.666…666 | 3.466…667 ×2 + 3.466…666 |
| Mutlu yol: borçlu maliyet / kefil kazanç | 1.2 / +1.0 | 0.6 / +0.4 |
| Temerrüt (1 taksit sonrası): kefil kaybı / bildiren / borçlu net | 4.908 / 0.075 / +4.633 | 5.108 / 0.075 / +4.833 |

**Demo ölçeği 0.5 MON, rep 0:** teminat 0.075 · komisyon 0.01 · borçluya 0.49 · prim 0.05 · toplam 0.55 · taksit ≈0.18333 ×3 (ceil + son kalan) · bounty 0.00375. #B temerrüdü (1 taksit, ödeme yok, kefil bildirir): kefil alır 0.075 (bounty da kendisine), kaybı 0.425.
**Bütçe:** deployer 9.977 MON; gas ~1e-7 MON/gas; deploy ≈0.22 MON; tx ≈0.01 MON. Fonlama tek betikle deployer'dan: borçlu A 0.3 · kefil K 1.2 (iki kredi) · #B borçlusu 0.15. Prova dahil < 4 MON.
**Reserve balance:** [YER TUTUCU — ayrı ajanda koşan test sonucu: geçici 0.5 MON cüzdandan art arda 3 × 0.1 MON]. Revert çıkarsa cüzdan bakiyeleri artırılır; mutlu yol zaten 3 değerli tx (talep, fon, repayAll).

## 5. Monad'a özel
- **Sync makbuz:** istemci yerel anahtarla imzalar → viem `sendTransactionSync` (yoksa `signTransaction` + `publicClient.sendRawTransactionSync`). Ekranda **"makbuz: N ms"** = imza sonrası → makbuz (`performance.now()`). Anlamı: tx bloğa girdi ve çalıştı (`latest`). "Kesinleşti" denmez; `finalized` süresi 03_TESTNET_LOG'a bir kez ayrı ölçülür.
- **Gas:** `estimateGas × 1.1`, sabit limit yok.
- **block.timestamp** 1 sn; grace ≥ 10 sn. Geri sayım son bloğun timestamp'i + yerel delta.
- **Okuma:** 1.5 sn'de bir `getBlockNumber`; değiştiyse tek `multicall` (`getLoans`, `profileOf`, `quote`) + bakiye. `watchContractEvent`/`eth_newFilter` yok. Opsiyonel "Son işlemler" = `getLogs(fromBlock = latest − 50)`.
- **128 KB** sorun değil. **Verify:** `forge verify-contract <ADDR> src/Kefalet.sol:Kefalet --chain 10143 --verifier sourcify --verifier-url https://sourcify-api-monad.blockvision.org/ --constructor-args $(cast abi-encode "constructor(address)" $TREASURY_ADDRESS)`.

## 6. Web (Next.js App Router, mevcut iskelet)

**Cüzdan (kullanıcı kararı):** yalnız uygulama içi cüzdan. `web/lib/account.ts`: `getAccount(): LocalAccount` (localStorage `kefalet.pk`; yoksa `generatePrivateKey`). Hesap kartı: adres + Kopyala + bakiye + **"Anahtarı dışa aktar"** + **"Anahtar içe aktar"** (tek input). Neden: localStorage origin'e bağlı, temizlenirse kilitli teminata erişim kaybolur; önceden fonlanmış demo hesapları içe aktarılır. Video yalnız `localhost:3000`'de; rol başına ayrı tarayıcı profili. mera = P2 (aynı `getAccount` yoluna kaynak; süre kalırsa).

**Rotalar (2):**
| Yol | İçerik |
|---|---|
| `/` | Başlık + hesap kartı (adres, bakiye, itibar, farklı kefil sayısı, sonraki prim %, anahtar içe/dışa) · "Kredi iste" formu (tutar, taksit 1–12 varsayılan 3, aralık 60 sn / 1 gün / 1 hafta, kefil adresi opsiyonel; canlı `quote`: teminat, prim %, taksit, eline geçecek) · "Kefil bekleyen talepler" (Requested, `createdAt`) · "Kredilerim" (borçlu/kefil) |
| `/kredi/[id]` | Durum, taksit takvimi + geri sayım, **borçlu sicil kartı** (itibar, temerrüt sayısı kırmızı, farklı kefil sayısı) · rol bazlı buton: "Kefil ol ve parayı ver" / "Taksiti öde" / "Tümünü öde" / "Temerrüt bildir" (isDefaultable) / "İptal". Her tx sonrası "makbuz: N ms" + MonadVision linki |

Veri yalnız zincirden; boş durum: "Henüz talep yok." Custom error adları Türkçe mesaja eşlenir.

**Metinler (Türkçe, altında küçük İngilizce):**
1. "Senet yok, noter yok. Kefilin var." — *No paperwork. Just someone who vouches for you.*
2. "Her ödediğin taksit bir sonraki kredini ucuzlatır." — *Every installment you pay makes your next loan cheaper.*
3. "Kuzenine kefil ol, parası takvimle geri gelsin." — *Back your cousin. Get paid back on schedule.*

## 7. 90 sn video
Kurulum: sol pencere **Borçlu**, sağ **Kefil** (ayrı profil). Kayıttan önce **#B**: 0.5 MON, 1 taksit, aralık 60 s, kefil = sağ hesap, fonlanmış, ödenmemiş → kayıtta "vadesi geçmiş" (önceden hazırlandığı söylenir; süre sayısı söylenmez).

| Süre | Ekran | Kanıt |
|---|---|---|
| 0–8 | Başlık | Tek cümle problem |
| 8–24 | Sol: 0.5 MON iste, kefil = sağ adres; teminat 0.075 | makbuz ms + hash |
| 24–40 | Sağ: talepte borçlu sicili → "Kefil ol ve parayı ver" → sol bakiye +0.49, takvim + geri sayım | ms |
| 40–54 | Sol: "Tümünü öde" (1 tx) → Repaid, teminat iade, itibar 0→1, sonraki prim %10→%8 | ms |
| 54–68 | Sağ: #B "vadesi geçmiş" → "Temerrüt bildir" → teminat kefile, borçlu itibar −2, sicilde kırmızı | ms + MonadVision |
| 68–76 | MonadVision verified kontrat (6–8 sn) | adres |
| 76–90 | Neden zincir (emanet) + ölçülmüş ms + bilinen sınır (kaçış teşviki, testnet) | 03_TESTNET_LOG |

## 8. İş paketleri ve sözleşme (KESİN)

**ABI akışı:** `forge build` → `npx tsx scripts/export-abi.ts Kefalet <adres>` → `web/lib/contracts.ts` (`contracts.Kefalet`). `NEXT_PUBLIC_KEFALET_ADDRESS` varsa adresi ezer. Frontend ABI'yi elle yazmaz. Struct/enum sırası §3.2'de donmuş; değişirse commit'te `ABI BREAK`.

| Paket | Ajan | İş | Kabul |
|---|---|---|---|
| C0 (≤15 dk) | contract-agent (hesap2) | §3 tam imza + event + error + struct ile derlenen stub (gövdeler revert/0), export-abi (sıfır adres), commit | `forge build` yeşil; `contracts.ts`'te Kefalet ABI |
| C1 | contract-agent | Gövdeler + testler | `forge test` yeşil |
| C2 (≤14:55) | contract-agent | Deploy betiği (tek komut, `TREASURY_ADDRESS`, gas ×1.1) + Sourcify + export-abi gerçek adres + demo cüzdan fonlama betiği; 03_TESTNET_LOG | Verified adres, ölçüm satırları. **14:55 kontrat dondurma** (gerçekleşen: deploy 14:25, `0xa3f5…0bC9`) |
| F1 | frontend-agent (hesap3) | §6: account.ts (içe/dışa aktar), 2 rota, quote, sicil kartı, sync tx + ms, multicall polling, hata eşleme | `npm run build` yeşil; C2 adresiyle testnette elle mutlu yol + temerrüt |
| Q1 | qa-pitch-agent (agy2) | README (problem, neden zincir, adres, ölçüm, Disclosed Earlier Work, **Bilinen sınırlar**: §3.9 kaçış teşviki, Sybil, temerrüt sonrası onarım yok, MON/stabilcoin, anahtar tarayıcıda), VIDEO_SENARYOSU (§7), `scripts/e2e.ts` (mutlu yol + 30 sn aralıklı temerrüt) | e2e testnette yeşil |

C0 ve F1 aynı anda başlar (F1 ilk 15 dk arayüz iskeleti); Q1 README hemen, e2e C2 sonrası.

**Forge testleri (öncelik; 14:40'ta yeşil değilse 6. madde sona):**
1. Mutlu yol taksitle (bakiyeler wei düzeyinde, rep +1, teminat iade, fee) · repayAll · başkası adına ödeme (rep borçluya).
2. Temerrüt (bounty + kefil payı = teminat, rep −2, defaultedCount) · erken bildirim reddi (`nextDueAt + grace` anında ret, +1 s kabul) · grace (60 → 10, 86400 → 8640).
3. Sybil: aynı kefilden ikinci Repaid rep artırmaz, farklı kefil artırır · `REP_MIN_PRINCIPAL` altı artmaz · prim rep 0..5 ve negatif.
4. `WrongValue` eksik/fazla · `SelfGuarantee` · `NotDesignated` · `TooManyOpenLoans` (4. talep) ve terminalde sayaç düşer · yanlış statü · iptal + iade · `withdrawFees` yalnız treasury · constructor sıfır adres.
5. Reddeden ve gaz yakan kefil kontratı → `pending` + `withdraw`; borçlu ödemesi geçer.
6. (sona) reentrancy saldırganı · fuzz: Σ taksit == totalDue; bakiye değişmezi.

**Zaman planı:**
| Saat | İş |
|---|---|
| 14:15–14:30 | C0 stub + ABI · F1 iskelet · Q1 README |
| 14:30–14:45 | C1 gövde + test · F1 ABI'ye bağlanır |
| 14:45–14:55 | C2 deploy + verify + fonlama · **14:55 kontrat dondurma** (gerçekleşen: deploy 14:25, `0xa3f5…0bC9`) |
| 14:55–15:20 | F1 testnette uçtan uca, e2e, ölçümler, yalnız UI hata düzeltme |
| 15:20–15:30 | #B hazırlığı, prova · **15:30 kod dondurma** |
| 15:30–16:15 | Kayıt (≤3), repo public + push, form · **16:30 freeze** |

## 9. Kapsam kesme (14:40 / 15:05 kontrolleri, sırayla)
Zaten kesildi: mera, ayrı `/profil`, canlı akış paneli, Bildiren penceresi, `/api/fund`.
Gerekirse: 1. "Son işlemler" getLogs listesi · 2. `designated` UI alanı (kontratta kalır) · 3. tek taksit butonu (yalnız "Tümünü öde") · 4. `withdraw` UI · 5. fuzz/reentrancy testleri.
Asla kesilmez: talep → fon → tümünü öde → Repaid + itibar; temerrüt (kefil penceresi); makbuz ms; verify; README (Disclosed Earlier Work + Bilinen sınırlar).

## 10. Riskler, varsayımlar

**Riskler**
- **R1 Zaman:** kontrat 14:55'te donar (gerçekleşen: deploy 14:25, `0xa3f5…0bC9`); sonrası redeploy (yeni adres + ABI + verify + #B) yapılmaz.
- **R2 Ekonomi (§3.9):** kaçış kârlı; caydırıcı = sosyal bağ + açık sicil. Dürüstçe söylenir.
- **R3 Reserve balance:** sonuç bekleniyor (§4 yer tutucu).
- **R4 Özgünlük:** Union Finance / Goldfinch benzeri; fark tanıdık-kefil çerçevesi + itibarla düşen fiyat + okunabilir açık sicil.
- **R5 Sybil:** tek-kefil-+1 freni kısmi; adres üretimi bedava.
- **R6 Problem:** MON ile borçlanma gerçekçi değil; pitch "kefalet kültürünü zincire taşıyan mekanizma, stabilcoin sonraki adım"; esnaf yerine "arkadaşına/kuzenine".
- **R7 Rol modeli:** kefil burada borç veren; klasik kefalet (kefil yalnız temerrütte öder, borç veren üçüncü kişi) seçilmedi.
- **R8 "Monad hızı şart" zayıf:** 60 sn taksit için 400 ms blok gerekmez. Dürüst cümle: "düşük gas mikro taksiti mümkün kılar, sync makbuz arayüzü anlık yapar; ölçtük: N ms."
- **R9 Burner:** anahtar tarayıcıda; temizlenirse kilitli teminat → dışa aktarma + README uyarısı.
- **R10 Prim sabitleme:** rep 4'te 3 ucuz kredi aynı anda açılabilir (MAX_OPEN_LOANS sınırlar).
- **R11 Temerrüt sonrası onarım yok** (V13): README sınırları.
- **R12 RPC limiti:** 2 pencere × 1.5 sn multicall ≈ 2–3 rps (< 20 rps); Ankr yedeği.
- **R13 Talep süresiz:** eski talep geç fonlanabilir; UI `createdAt` gösterir.

**Varsayımlar (v2):** V1 native MON (kesin) · V2 aralık 30 s–365 gün, demo 60 s · V3 burner + içe/dışa aktarma, mera P2, relayer yok (kesin) · V4 prim `max(%2, %10 − %2×max(rep,0))`, talepte sabit · V5 %2 komisyon anaparadan, fon anında · V6 1–12 taksit, UI 3, ceil + son kalan · V7 talep süresiz · V8 rep +1 (yeni kefil, ≥0.05) / −2 · V9 REP_MIN_PRINCIPAL 0.05 · V10 herkes öder (kesin) · V11 düz prim · V12 gecikme cezası yok, grace `max(10, interval/10)` · V13 temerrüt terminal · V14 bounty teminatın %5'i · V15 en çok 3 açık kredi · V16 demo 0.5 MON.

**Jüri öz-değerlendirmesi**
| Kriter | Tahmin | Not |
|---|---|---|
| 3 kapı | geçer | Commit geçmişi, verified kontrat, iddia canlı; #B önceden kurulduğu söylenir |
| Execution 24 | 3.5–4 | 2 rota + tek kontrat; risk zaman |
| On-chain 20 | 4 | Emanet + otomatik tazminat + açık sicil; Monad hız argümanı orta (R8) |
| Problem 16 | 3 | R6, R2 |
| Özgünlük 12 | 3 | R4 |
| Sunum 8 | 4 | İki pencere, ms sayacı, dürüst sınırlar |

Kaynak (mera, P2): https://docs.monad.xyz/guides/mera

Bağlantılar: [[00_DASHBOARD]] · [[MIMARI_ELESTIRI]] · [[01_MIMARI_VE_AJANLAR]] · [[VIDEO_SENARYOSU]] · [[03_TESTNET_LOG]]
