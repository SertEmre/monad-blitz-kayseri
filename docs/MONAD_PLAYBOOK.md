# MONAD_PLAYBOOK.md — Monad Blitz Kayseri v2 (Claude Code Referansı)

> ⚠ **Organizatör kuralları geçerlidir → [[00_DASHBOARD]] "Resmi kurallar".** Bu dosyada eskiyenler: 2 dk canlı pitch ve slayt yok (≤90 sn ekran kaydı); freeze 16:30; kod dondurma 15:30; tarih 19.12 (20.12 değil); "Vercel + QR zorunlu" PDF'te şart değil.

> Tema: **Consumer Applications on Monad** · Süre: 09:00–21:00 · Tek kişi · Puan: **%80 jüri + %20 topluluk oyu**
> Son doğrulama: 19 Aralık 2026 (docs.monad.xyz, Kaskad ve Swarm repoları, miniapp template).
> **Kural:** Bu dosyadaki ağ değerleri hackathon sabahı organizatörün paylaştığı bilgilerle çelişirse **organizatörün dediği geçerlidir**.

---

## 0. TL;DR (Claude Code için)

- Zincir: **Monad Testnet, chainId `10143`**, RPC `https://testnet-rpc.monad.xyz`, viem'de `import { monadTestnet } from "viem/chains"` (viem ≥ 2.40.0).
- Stack: **Foundry + Next.js (App Router, TS) + viem/wagmi + Vercel**. Giriş: Privy (Google) **veya** passkey; gas için sunucu tarafında relayer.
- Tek bir çekirdek zincir üstü döngü kur → testnet'e deploy et → Sourcify'da doğrula → canlı URL + QR → E2E script ile dağıtılmış kontrata karşı test et.
- **Gas, `gas_used`'a göre değil `gas_limit`'e göre kesilir** → gas limitini ölçüp küçük bir pay ekle, körlemesine 30M verme.
- **`eth_getLogs` 100 blokla sınırlı** (300 ms blokta ≈ 30 sn) → UI state'ini event'ten değil **kontrat view fonksiyonlarından** oku.
- Sahne cümlesi soyut "hızlı" değil, ölçülmüş sayı olmalı: "tx → makbuz X ms", "P256 doğrulama 6.900 gas (Solidity'de ~300k)", "Ethereum'un tx tavanını aşan iş Monad'da tek tx".

---

## 1. Kazanan Proje Analizi

### 1.1 İncelenen kazananlar

| | **Kaskad** (Blitz İstanbul 2026) | **Swarm** (Blitz Hyderabad V3, kazanan) |
|---|---|---|
| Ne | Aave tasfiye kaskadı simülatörü, tek tx'te | Cüzdansız, cevap başına ödeme yapan veri etiketleme pazarı |
| Zincir üstü | 32-byte paketli pozisyon slotları (MIP-8 sayfa dostu), max-heap motor, Guard kontratı piyasayı durdurur | `TaskPool`, `WebAuthn` (P256 @ `0x0100`), `WorkReceipt` (zincir üstü SVG NFT), `DemoUSD`, `EIP712` |
| UX | Önizlemeler bedava `eth_call`; varsayılan geçici cüzdan + sponsorlu gas; tarayıcı cüzdanı veya Mera passkey opsiyonel | Google/Privy gömülü cüzdan veya Face ID passkey; relayer gas öder |
| Ölçülmüş kanıt | 10k pozisyon: Monad 17,7M gas (30M'nin %59'u) vs Ethereum 42,3M (16,77M tx tavanının 2,52 katı, sığmaz). Pozisyon okuma ~164 gas vs 2.100. Send→receipt ort. **336 ms** | Passkey payout ~206k gas; P256 precompile **6.900 gas vs ~300k** Solidity doğrulayıcı; 51 kontrat testi, 1.593 istemci kontrolü |
| Güven | Doğrulanmış kontratlar, 43 Foundry testi (fuzz/invariant), Slither | Sourcify doğrulama, 3 E2E script, relayer sahte cevap üretemez/ödemeyi yönlendiremez |

Diğer Blitz kazananları için kamuya açık detaylı veri bulunamadı (Blitz sayfaları sonuç yayınlamıyor). Bilinen bağlam: Blitz Mayıs 2025'ten beri 30+ şehirde yapıldı; çoğu edisyon "consumer app" odaklı ve **canlı izleyici/katılımcı oylamalı**. Kayseri'de oyların %20'si topluluktan, bu yüzden **salonun telefonuyla katılabildiği demo** ekstra puan getirir.

### 1.2 Ortak kazanan desenler

1. **Gerçek ürün = altyapı, ekran = demo.** Swarm "etiketleme"yi değil "herkese saniyede birkaç sent ödeme rayı"nı sattı. Kaskad bilinen bir hesaplamayı (sekme fiziği → tasfiye zinciri) yeni probleme taşıdı.
2. **Sayıyla konuşmak.** Her iddianın yanında ölçülmüş gas/ms/limit değeri var; hepsi explorer linkiyle kontrol edilebilir.
3. **Sıfır blokzincir sürtünmesi.** Seed phrase yok, MON yok, eklenti yok. Relayer gas öder, kontrat imzayı kendisi doğrular (güvenden bağımsız).
4. **Doğrulanabilirlik paketi:** doğrulanmış kontrat + canlı Vercel URL + README'de tx hash'leri + test sayısı.
5. **Dürüst sınırlar.** Kaskad README'si modelin sınırlamalarını açıkça listeliyor, bu güven veriyor.

### 1.3 Jüri formülü: üç soru (kodlamadan önce cevapla, cevap yoksa fikri ele)

| Soru | Kaskad'ın cevabı | Swarm'ın cevabı | Senin şablonun |
|---|---|---|---|
| **Neden zincirde?** | Risk sonucu herkesin doğrulayabileceği ortak zeminde durmalı; başka kontrat (Guard) okuyup aksiyon alıyor | Aracısız, anında, doğrulanabilir ödeme + kullanıcının adresine kalıcı makbuz | "X'i sunucuda yapsaydım kullanıcı ___'a güvenmek zorunda kalırdı" |
| **Neden Monad?** | Ölçüm: Ethereum tx tavanını aşan iş Monad'da tek tx | P256 precompile + düşük ücret sayesinde sent altı ödeme anlamlı | Bir sayı: ms, gas, tx/sn, ücret. Ethereum/L2 kıyaslaması |
| **Kim kullanacak?** | Borç verme protokolleri, risk yöneticileri (bugün bu analize para ödeyenler) | AI veri talep edenler + banka/cüzdanı olmayan çalışanlar | Adı konmuş bir kişi tipi + bugün bu işi nasıl çözdüğü |

### 1.4 1 günlük hackathonda ne kazanır, ne elenir

**Kazanır:** tek çekirdek döngü (kullanıcı aksiyonu → tx → anında görünür sonuç), telefondan 10 saniyede denenen demo, ölçülmüş tek bir "neden Monad" sayısı, cila yerine çalışırlık.

**Elenir (zaman yetmez / ikna etmez):**
- Çoklu kontrat + oracle + köprü + token ekonomisi içeren sistemler.
- Off-chain indexer'a bağımlı UI (getLogs limiti yüzünden sahnede boş ekran riski).
- Var olanın kopyası (bir başka DEX/NFT mint sitesi) veya "kim kullanır?" sorusu cevapsız fikirler.
- AI/LLM ağırlıklı ama zinciri dekor olan projeler.
- Mainnet, gerçek para, KYC gerektiren akışlar.
- Sadece unit test ile doğrulanmış imza akışları (Swarm'daki 32-byte padding hatası ancak E2E'de çıktı).

---

## 2. Monad Teknik Bilgileri ve Avantajları

### 2.1 Testnet ağ bilgileri (docs.monad.xyz, doğrulandı)

| Parametre | Değer |
|---|---|
| Chain ID | `10143` |
| Para birimi | `MON` |
| RPC (Monad Foundation) | `https://testnet-rpc.monad.xyz` · WS `wss://testnet-rpc.monad.xyz` · 20 rps, batch 100, archive var |
| RPC (Monad Foundation 2) | `https://rpc-testnet.monadinfra.com` · `wss://rpc-testnet.monadinfra.com` |
| RPC (Ankr) | `https://rpc.ankr.com/monad_testnet` · 300 istek/10 sn, archive yok, `debug_*` yok |
| Explorer | `https://testnet.monadvision.com` · `https://testnet.monadscan.com` |
| Faucet | `https://faucet.monad.xyz` (şartlar sayfada yazmıyor; sabah dene, olmazsa organizatörden iste) |
| Ağ görselleştirme | `https://www.gmonads.com/?network=testnet` |
| Sourcify verifier | `https://sourcify-api-monad.blockvision.org/` |
| Testnet reset | 2025-12-16'da genesis'ten sıfırlandı (eski adresler geçersiz olabilir) |

**Canonical kontratlar (testnet):** WMON `0xFb8bf4c1CC7a94c73D209a149eA2AbEa852BC541` · Multicall3 `0xcA11bde05977b3631167028862bE2a173976CA11` · Permit2 `0x000000000022d473030f116ddee9f6b43ac78ba3` · CreateX `0xba5Ed099633D3B313e4D5F7bdc1305d3c28ba5Ed` · EntryPoint v0.7 `0x0000000071727De22E5E9d8BAf0edAc6f37da032` · EntryPoint v0.8 `0x4337084d9e255fF0702461CF8895cE9E3b5Ff108` · x402 ExactPermit2Proxy `0x402085c248EeA27D92E8b30b2C58ed07f9E20001`.

### 2.2 Performans parametreleri

| | Değer | Not |
|---|---|---|
| Blok süresi | **300 ms** (güncel docs) | Bazı docs sayfaları hâlâ 400 ms diyor; sahnede kendi ölçtüğün send→receipt değerini kullan |
| Tx gas limiti | **30M** | Ethereum tx tavanı 16.777.216 (EIP-7825) |
| Blok gas limiti | 150M (güncel docs; changelog 200M diyor) | ~500M gas/sn |
| Min base fee | 100 MON-gwei | 200k gas'lık tx ≈ 0,02 MON |
| `eth_call` gas limiti | public RPC'lerde 200M | Ağır "önizleme" hesapları bedava `eth_call` ile yapılabilir (Kaskad deseni) |
| Kontrat boyutu | 128 KB (init 256 KB) | Ethereum: 24 KB / 48 KB |
| Bellek | Doğrusal genişleme, tx başına 8 MB | Büyük in-memory dizi/heap ucuz |

### 2.3 Sahnede gösterilebilecek somut özellikler

1. **Anında onay UX'i:** `eth_sendRawTransactionSync` destekleniyor → tek RPC çağrısında makbuz (Kaskad ort. 336 ms ölçtü). UI'da "tx → onay: 0,34 sn" sayacı göster.
2. **P256 precompile (`0x0100`, EIP-7951):** Face ID/parmak izi ile zincir üstü imza; 6.900 gas. Seed phrase'siz onboarding'in teknik kanıtı.
3. **30M tx tavanı + ucuz sıralı depolama:** 128 ardışık slot bir "sayfa"; sayfaya ilk erişim cold, sonrası warm. Veriyi 32-byte'a paketleyip ardışık dizilerde tut → tek tx'te binlerce kayıt işle. Ethereum'da sığmadığını yerel forkta göster.
4. **Gasless/gömülü cüzdan:** Privy + sunucu relayer veya EIP-7702 / ERC-4337 (EntryPoint v0.7/0.8 testnet'te hazır).
5. **x402 mikro ödeme:** x402 proxy kontratları testnet'te deploy edilmiş → HTTP 402 ile içerik/API başına ödeme demosu.
6. **Gerçek zamanlı akış:** WS `monadNewHeads`/`monadLogs` her bloğun commit durumunu (Proposed → Voted → Finalized) gönderir; canlı pano için ideal.

### 2.4 Monad'a özgü tuzaklar (kodlarken uy)

1. **Gas limiti kesilir, gas used değil.** `estimateGas` × ~1,1–1,2 kullan. Relayer'da sabit 5M gibi limitler bakiyeyi hızla eritir.
2. **`eth_getLogs` = 100 blok** (≈30 sn). Geçmişi event'ten taramaya çalışma; state'i view fonksiyonlarıyla oku (Swarm da bu yüzden kontrat state'inden okudu). Gerekirse Envio HyperSync.
3. **`block.timestamp` 1 sn çözünürlüklü**, ardışık bloklar aynı timestamp'i paylaşır. Süre/sıralama için timestamp'e değil sayaç/nonce'a güven; "N blok" sabitlerini 300 ms'ye göre ayarla.
4. **Cold SLOAD 8.100 gas.** `transfer`/`send` (2.300 stipend) ile storage okuyan `receive`'li kontrata ödeme **revert eder** → her zaman `call{value:}` kullan.
5. **Reserve balance (10 MON):** Bakiyeyi aşan harcamalı tx'ler bloğa girip execution'da revert edebilir ama gas öder. EIP-7702 delege EOA'lar 10 MON altına düşemez. Relayer cüzdanında bol MON tut.
6. **Global mempool yok;** `eth_sendRawTransaction` başarısı "node kabul etti" demek, tx'in gireceği garanti değil (nonce boşluğu kabul edilebilir). Makbuzu bekle; relayer'da nonce'u tek yerden yönet (paralel isteklerde kuyruk).
7. **Blok etiketleri:** `latest` = spekülatif (oy yok). Para hareketini UI'da "kesin" göstermek için `safe`/`finalized` kullan; demo için `latest` yeterli.
8. **Blob (type 3) tx yok, `eth_getProof` yok,** full node arbitrary geçmiş state vermez.
9. **Foundry:** Foundry ≥ 1.8.0'da Monad ağ ayarını etkinleştir (Monad gas fiyatlaması + precompile'lar). Eski sürümlerde yerel P256 testi için `forge test --odyssey`.
10. **Swarm'dan hata kayıtları:** (a) eksik ABI girdisi → liste sessizce boş; ABI'yi `out/` klasöründen otomatik üret. (b) Solidity dizi elemanlarını 32-byte'a pad'ler, istemci pad'lemezse imza sessizce reddedilir → imza akışını deploy edilmiş kontrata karşı E2E test et. (c) WebAuthn public key döndürmez → `keccak256(credentialId) => userId` eşlemesini kayıtta zincire yaz. (d) Challenge'a intent hash'ini göm (replay koruması).
11. **Privy:** localhost + Vercel URL'sini allowed origins'e ekle, yoksa login penceresi sessizce kapanır. Gömülü cüzdan için "Export private key" kaçış yolu bırak.
12. **Sırlar:** `RELAYER_PRIVATE_KEY` asla `NEXT_PUBLIC_` ile başlamaz. Relayer route'a rate limit + minimum bakiye kontrolü koy (Kaskad: 10 MON taban).

---

## 3. 6 Saatte Çalışan MVP Mimarisi

### 3.1 Stack

| Katman | Seçim | Neden |
|---|---|---|
| Kontrat | **Foundry** (forge, cast, anvil) + Solidity ^0.8.24 | Kaskad + Swarm; hızlı test, tek komut deploy/verify. Hardhat'e gerek yok |
| Frontend | **Next.js App Router + TS + Tailwind** (+ shadcn/ui) | Üç referansın hepsi; API route = relayer aynı repoda |
| Zincir istemcisi | **viem ≥ 2.40** (+ wagmi gerekiyorsa) | `monadTestnet` hazır; `sendRawTransactionSync` desteği |
| Giriş | En hızlısı: **Privy** (Google + gömülü cüzdan). Wow faktörü: **WebAuthn passkey** (Swarm `WebAuthn.sol`) | Kullanıcı hiç MON görmesin |
| Gas | Next.js API route relayer (`/api/relay`) | Kontrat imzayı doğrular, relayer sadece taşır |
| Hosting | **Vercel** + QR kod | Jüri ve salon telefondan açar |
| Alternatif kanal | `monad-miniapp-template` (Farcaster) | Sadece sosyal yayılım fikri seçilirse; `cloudflared` tünel ve manifest imzası ek zaman ister |

### 3.2 Klasör yapısı

```
/contracts        (foundry)
  src/App.sol
  test/App.t.sol
  script/Deploy.s.sol
  foundry.toml
/web              (next.js)
  app/page.tsx            # kullanıcı ekranı (mobil öncelikli)
  app/live/page.tsx       # projektör panosu (WS + view poll)
  app/api/relay/route.ts  # relayer (server only)
  lib/chain.ts            # viem clients, monadTestnet
  lib/contracts.ts        # adres + ABI (script ile üretilir)
/scripts
  e2e.ts                  # deploy edilmiş kontrata karşı uçtan uca
  export-abi.ts
```

### 3.3 Kritik komutlar

```bash
# Foundry
forge init contracts && cd contracts
forge test -vv                         # eski foundry'de P256 için: forge test --odyssey -vv
forge script script/Deploy.s.sol --rpc-url https://testnet-rpc.monad.xyz --broadcast --private-key $PK
forge verify-contract <ADDR> src/App.sol:App --chain 10143 \
  --verifier sourcify --verifier-url https://sourcify-api-monad.blockvision.org/
cast send <ADDR> "fn(uint256)" 1 --rpc-url https://testnet-rpc.monad.xyz --private-key $PK

# Next.js
npx create-next-app@latest web --ts --tailwind --app
cd web && npm i viem @privy-io/react-auth
npx tsx ../scripts/e2e.ts
```

`foundry.toml`:
```toml
[rpc_endpoints]
monad_testnet = "https://testnet-rpc.monad.xyz"
```

`lib/chain.ts`:
```ts
import { createPublicClient, createWalletClient, http } from "viem";
import { monadTestnet } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";

export const publicClient = createPublicClient({ chain: monadTestnet, transport: http() });

// SADECE server tarafında (api route) import et
export const relayer = () =>
  createWalletClient({
    chain: monadTestnet,
    transport: http(),
    account: privateKeyToAccount(process.env.RELAYER_PRIVATE_KEY as `0x${string}`),
  });
```

### 3.4 Referans repolar

- `monad-developers/monad-miniapp-template` — Farcaster mini app, `useMiniAppContext`, `composeCast`, `switchChain(10143)`.
- `divyanshkhurana06/swarm` — `WebAuthn.sol` (P256), `EIP712.sol`, relayer route, `WorkReceipt` SVG NFT, E2E scriptleri. **Passkey isteniyorsa buradan kopyala.**
- `mryavascann/kaskad` — paketli slot ledger, heap motor, sponsorlu geçici cüzdan, "boundary meter" (gas/memory/Ethereum kıyas) UI fikri.
- docs: `docs.monad.xyz/developer-essentials/differences`, `/gas-pricing`, `/reference/rpc-limits`. LLM için index: `https://docs.monad.xyz/llms.txt`.

### 3.5 Zaman planı (GÜNCEL → [[00_DASHBOARD]] Zaman planı)

> Eski 09:00–21:00 tablosu geçersiz: kesin teslim **16:30**, kod dondurma **15:30**, 15:30–16:15 video + teslim. Özet: ~12:15 fikir kilidi → ~13:15 kontrat deploy → 14:00 kesme (çekirdek döngü çalışmıyorsa kapsam kes) → 15:30 dondurma → ≤90 sn kayıt → 16:30 freeze.

---|---|
| 09:00–10:00 | Workshop dinle; RPC/faucet/teslim kurallarını öğren; fikri 3 soruyla kilitle; repo iskeleti |
| 10:00–12:00 | Kontrat + testler + deploy + verify (öğleden önce testnet'te adres olsun) |
| 12:00–15:30 | Next.js: giriş, tek ana aksiyon, relayer, canlı pano |
| 15:30–17:00 | E2E script, Vercel deploy, telefondan gerçek test, ölçüm (ms/gas) |
| 17:00–18:30 | Cila: boş/yükleniyor durumları, QR, README (adresler, tx hash'leri, sayılar) |
| 18:30–20:00 | 2 dk pitch provası (3 kez), yedek video kaydı, relayer bakiyesi kontrol |
| Kural | 15:30'da çekirdek döngü çalışmıyorsa kapsamı kes, yeni özellik ekleme |

---

## 4. Fikir Önerileri (bağlayıcı değil, başlangıç noktası)

Kendi fikrini üretirken filtre: **(1)** 3 soruya cevap var mı, **(2)** tek kontrat + tek ana fonksiyonla demo edilebiliyor mu, **(3)** salondaki insanlar telefonlarıyla 10 saniyede katılabiliyor mu (topluluk oyu %20), **(4)** sahnede gösterilecek tek bir ölçülmüş sayı var mı.

### Fikir 1 — CrowdTap: salonun oynadığı gerçek zamanlı zincir üstü oyun
- **Değer önerisi:** QR'ı okutan herkesin her dokunuşunun bir tx olduğu, iki takımın projektörde canlı halat çektiği oyun; Web2 kadar akıcı ama her hamle zincirde.
- **Kontrat:** `mapping(address => uint8) team`, `uint256[2] score` (tek slot paketli olabilir), `mapping(address => uint32) taps`, `tap()` (relayer veya oturum anahtarı ile), round başlat/bitir, kazanan takıma SVG rozet.
- **Neden Monad (ölçülebilir):** 300 ms blok + sync send; panoda "son 10 sn'de X tx, ort. onay Y ms". Aynı yükün Ethereum'da (12 sn blok) nasıl görüneceğini yan yana göster.
- **Demo:** Jüri + salon QR okutur → takım seçer → 30 sn tıklar → projektörde ip hareket eder, tx sayacı akar → kazanan takıma rozet basılır, explorer'da tek tx açılır.
- **Not:** Topluluk oyu için en güçlü aday; relayer nonce kuyruğu ve rate limit şart. Kullanıcı başına geçici (burner) anahtar + relayer'dan küçük MON fonlama da olur.

### Fikir 2 — TipWall: Face ID ile mikro bahşiş + hatıra rozeti
- **Değer önerisi:** Konuşmacıya/içerik üreticisine uygulama ve cüzdan olmadan, Face ID ile birkaç kuruşluk bahşiş gönderip anında zincir üstü SVG rozet almak.
- **Kontrat:** `credentialHash => userId` kurtarma eşlemesi, `mapping(uint256 => uint256) creatorBalance` (iç defter), çekim alt sınırı, `tip(creatorId, amount, sig)` P256 doğrulamalı, `KudosReceipt` ERC-721 (`tokenURI` zincir üstü SVG).
- **Neden Monad:** P256 precompile 6.900 gas (Solidity'de ~300k) + düşük ücret → sent altı bahşiş ekonomik. Bunu panoda tx başına maliyet olarak göster.
- **Demo:** QR → Face ID ile kayıt (3 sn) → konuşmacıya bahşiş → projektörde akış + telefonda rozet.

### Fikir 3 — PayPerView402: x402 ile içerik/API başına ödeme
- **Değer önerisi:** Blog yazısı, AI yanıtı veya API çağrısının abonelik yerine çağrı başına birkaç kuruşla ödendiği, HTTP 402 tabanlı ödeme duvarı.
- **Kontrat:** Mümkünse testnet'teki x402 Permit2 proxy'leri + bir demo stablecoin; kendi tarafında `mapping(bytes32 => address) unlockedBy` ve yazar bakiyesi.
- **Neden Monad:** Testnet'te x402 altyapısı hazır deploy edilmiş; düşük ücret + hızlı onay sayesinde ödeme → içerik açılması bir saniyenin altında. Sahnede "ödeme → içerik: X ms".
- **Demo:** Kilitli makaleye tıkla → 402 → tek dokunuşla öde → içerik açılır → yazarın panosunda gelir artar.
- **Risk:** x402 SDK'sının Monad testnet ile çalıştığını sabah 30 dk içinde doğrula; olmazsa kendi basit `payAndUnlock()` akışına dön.

### Fikir 4 — OneTxSettle: binlerce kişilik yarışma/bahis havuzunu tek tx'te sonuçlandırma
- **Değer önerisi:** Tahmin yarışması veya grup harcaması gibi çok katılımcılı bir havuzu, tüm sıralama ve ödülleri tek atomik işlemde dağıtan tüketici uygulaması.
- **Kontrat:** Her girişi tek `uint256` slota paketleyen dizi (adres indeksi + skor + tahmin), `settle()` sıralar ve iç deftere ödül yazar, `claim()`.
- **Neden Monad:** Kaskad'ın yöntemini kopyala: N = 5.000 / 10.000 katılımcı için Monad gas'ı vs. yerel Ethereum forku; Ethereum'un 16,77M tx tavanını aşıp aşmadığını "boundary meter" ile göster.
- **Demo:** 5.000 sahte + salondan gerçek tahminler → "Sonuçlandır" → tek tx, gas göstergesi, explorer linki.
- **Not:** Finans ilgisine uygun; teknik olarak en ölçülebilir ama sosyal katılımı Fikir 1 kadar güçlü değil. İkisini birleştir: salon tahmin yapar, sonuç tek tx'te.

### Fikir 5 — PulseCanvas: salonun ortak zincir üstü piksel tuvali
- **Değer önerisi:** Herkesin telefonundan ortak bir tuvale piksel bıraktığı, tuvalin tamamının kontrat state'inde yaşadığı ve sonunda katılımcıya "katkı makbuzu" NFT'si verildiği etkileşimli pano.
- **Kontrat:** `uint256[] canvas` (her slotta 32 piksel × 8-bit renk; 128 slotluk sayfa = 4.096 piksel tek sayfada warm), kullanıcı başına cooldown (timestamp yerine blok/sayaç), `paint(x, y, color)` ve `batchPaint`.
- **Neden Monad:** Sayfa bazlı depolama → tuvalin tamamı ucuz okunur/yazılır; canlı pano WS `monadNewHeads` ile her 300 ms'de güncellenir.
- **Demo:** Projektörde boş tuval → salon boyar → "Kayseri v2" yazısı ortaya çıkar → explorer'da son tx'ler, herkese makbuz.

---

## 5. Teslim ve Pitch Kontrol Listesi (GÜNCEL liste: [[00_DASHBOARD]]; aşağıdaki 2 dk pitch/QR maddeleri eskidi)

- [ ] Public GitHub repo + README: problem, 3 soru cevabı, kontrat adresleri (MonadVision linkli), örnek tx hash'leri, ölçülmüş sayılar, nasıl çalıştırılır, bilinen sınırlar
- [ ] Kontrat(lar) Sourcify'da doğrulanmış
- [ ] Canlı Vercel URL + QR (PDF'te şart değil, opsiyonel; kayıt yerel uygulamayla da olur)
- [ ] Telefondan, giriş yapmamış biriyle uçtan uca test edildi
- [ ] Relayer bakiyesi dolu, rate limit açık, sırlar sunucu tarafında
- [ ] ~~2 dk pitch~~ → **≤90 sn video**: 10 sn problem → 50 sn canlı demo → 15 sn neden zincir/Monad (ölçülmüş sayı) → 15 sn kim kullanır + finansal model ([[VIDEO_SENARYOSU]])
- [ ] Wi-Fi/RPC çökerse diye yedek ekran kaydı (önceden çekilmiş başarılı akış)
- [x] Teslim formatı teyit edildi: repo + kontrat adresi + ≤90 sn video (blitz.devnads.com, 16:30) · README'de "Disclosed Earlier Work"

---

### Bilinmeyenler (PDF ile kapananlar [[00_DASHBOARD]]'da; RPC/faucet PDF'te yok)
- Organizatörün önerdiği RPC (public RPC 20 rps; salon aynı anda vurursa limit yenebilir → Ankr'ı yedek tut).
- Faucet şartları / organizatörün MON dağıtıp dağıtmayacağı.
- Önceden yazılmış kod kuralı (boilerplate genelde serbest, proje kodu genelde gün içinde yazılmalı).
- Jüri kriterlerinin tam listesi ve pitch süresi.


Bağlantılar: [[00_DASHBOARD]]
