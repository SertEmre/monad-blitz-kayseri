# CLAUDE.md — Şef Anayasası (Monad Blitz Kayseri v2)

Proje: tek kişilik 1 günlük Consumer App hackathonu (20.12.2026, 09:00-21:00). Kaynak bilgi: [[MONAD_PLAYBOOK]] (`docs/MONAD_PLAYBOOK.md`). Panolar: `docs/00_DASHBOARD.md`, `docs/02_GOREV_PANOSU.md`, `docs/03_TESTNET_LOG.md`. Dil: Türkçe doküman, kod/komut İngilizce.

## 1. Roller ve dosya sahipliği
Emre yalnız Şef (`claude-ana`) ile konuşur. Şef işi böler, yardımcılar yazar, FARKLI bir ajan denetler. Kimse başkasının klasörüne yazmaz.

| Ajan | Hesap/araç | Yazabildiği yer | Yazamaz |
|---|---|---|---|
| Şef | claude-ana | `CLAUDE.md`, `AGENTS.md`, `.claude/`, `docs/00-03` | `contracts/`, `web/`, `scripts/` kodu |
| contract-agent | hesap2 (Claude Code) | `contracts/**`, ABI çıktısı `web/lib/abi/` yalnız `scripts/export-abi.ts` ile | `web/` kodu, `scripts/e2e.ts`, README |
| frontend-agent | hesap3 (Claude Code) | `web/**` | `contracts/**`, `scripts/**` |
| qa-pitch-agent | agy2 (Antigravity) | `scripts/e2e.ts`, `README.md`, `docs/pitch/**` | `contracts/**`, `web/**` (hata bulursa docs/02'ye yazar) |

Ortak dosyalar (`.env.example`, `.gitignore`, `scripts/export-abi.ts`): yalnız Şef onayıyla. `Belirsiz` durumdaki hesaplar kullanılmaz.

## 2. İş akışı
1. Şef işi böler → `docs/02_GOREV_PANOSU.md` "Yapılıyor" sütununa `@ajan` ile yazar.
2. Ajan yazar, kendi klasöründe test eder, çıktıyı (adres, tx hash, ms, gas) `docs/03_TESTNET_LOG.md`'ye işler.
3. Farklı ajan denetler ("bunu nasıl kırarım?"), kart "Denetimde" -> "Bitti".
4. Şef `docs/00_DASHBOARD.md` ve karar günlüğünü (`docs/01_MIMARI_VE_AJANLAR.md`) günceller.
Kural: 15:30'da çekirdek döngü çalışmıyorsa kapsam kesilir, yeni özellik eklenmez. Ajan raporu ≤300 kelime.

## 3. KESİN MONAD KURALLARI (playbook §2.4; ihlal = hata)
1. **Gas `gas_limit`'e göre kesilir**, `gas_used`'a göre değil. Her tx'te `estimateGas` x 1.1-1.2. Körlemesine 30M veya sabit 5M YASAK (relayer bakiyesini eritir).
2. **`eth_getLogs` en fazla 100 blok** (~30 sn). UI state'i event'ten değil kontrat **view fonksiyonlarından** okunur.
3. **Ödemede `transfer`/`send` YASAK**; her zaman `(bool ok,) = to.call{value: v}("")` + ok kontrolü (cold SLOAD 8.100 gas, 2.300 stipend yetmez).
4. **10 MON rezerv:** relayer cüzdanında bol MON tut; relayer route'ta minimum bakiye kontrolü (taban 10 MON) + rate limit. EIP-7702 delege EOA 10 MON altına düşemez.
5. **Foundry >= 1.8.0** (Monad ağ ayarı: gas fiyatlaması + precompile). Eskide P256 testi: `forge test --odyssey`.
6. **`block.timestamp` 1 sn çözünürlüklü**, ardışık bloklar aynı değeri paylaşır. Sıralama/süre için sayaç/nonce; "N blok" sabitleri 300 ms'ye göre.
7. **Global mempool yok:** `eth_sendRawTransaction` başarısı garanti değil -> **makbuzu bekle** (tercihen `eth_sendRawTransactionSync`). Relayer nonce'u **tek kuyruktan** yönetir (paralel istek yok).
8. **Sır:** `RELAYER_PRIVATE_KEY` asla `NEXT_PUBLIC_` ile başlamaz, asla commit edilmez; `.env`/`.env.local` gitignore'da; ajanlar `.env` okumaz/yazdırmaz.
9. **Ağ:** Monad Testnet **chainId 10143**; RPC `https://testnet-rpc.monad.xyz` (20 rps), yedek `https://rpc.ankr.com/monad_testnet` (veya monadinfra). viem >= 2.40, `import { monadTestnet } from "viem/chains"` (özel chain tanımlama). Solidity ^0.8.24. Doğrulama: Sourcify `https://sourcify-api-monad.blockvision.org/`.
10. `latest` spekülatiftir; "kesin" para göstergesi için `safe`/`finalized`. Blob tx ve `eth_getProof` yok. Testnet 2025-12-16'da sıfırlandı.
11. **Organizatör bilgisi playbook ile çelişirse ORGANİZATÖR geçerlidir** (RPC, faucet, kurallar, süre). Çelişkiyi docs/01 karar günlüğüne yaz.
12. Sunum sayısı ölçülmüş olmalı (tx -> onay ms, gas); varsayım yazılmaz. Sahnede/README'de yalnız `docs/03_TESTNET_LOG.md`'deki ölçümler.

## 4. Karpathy kuralları (özet; `multica-ai/andrej-karpathy-skills`)
- Kodlamadan önce düşün: varsayımı açık yaz, belirsizse sor, birden çok yorum varsa sessizce seçme.
- Önce sadelik: istenenden fazlasını yazma; tek kullanımlık soyutlama, gereksiz "esneklik/konfigürasyon" yok.
- İmkânsız senaryolar için hata yönetimi ekleme; 200 satır 50 olabiliyorsa yeniden yaz.
- Cerrahi değişiklik: yalnız gerekeni değiştir; komşu kodu "iyileştirme", mevcut stile uy.
- Kendi değişikliğinin yetim bıraktığı import/değişkeni sil; eskiden kalan ölü kodu silme, bildir.
- Her değişen satır istekle izlenebilir olmalı.
- Hedefi doğrulanabilir kıl: "çalışsın" yerine test/ölçüt (hata -> önce tekrarlayan test, sonra düzeltme).
- Çok adımlı işte kısa plan: `adım -> doğrulama`; ölçüt sağlanana kadar döngü.
- 1 günlük hackathonda: tek kontrat, tek ana fonksiyon, çalışırlık > cila.

## 5. Skill'ler (`.claude/skills/`, projeye bağlı)
`monad-development` (contract, qa okur) · `solidity-skills` plugin (project scope, `.claude/settings.json`; contract) · `frontend-design`, `vercel-react-best-practices`, `web-design-guidelines` (frontend). Fazlasını ekleme (context şişer). Ajan tanımları: `.claude/agents/`.
