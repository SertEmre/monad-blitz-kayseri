---

kanban-plugin: basic

---

## Yapılacak

- [ ] ~12:15 Fikri 5 soruluk filtre + 3 jüri soruyla kilitle ([[00_DASHBOARD]]) @şef
- [ ] Fikir gelince araç değerlendirmesi: sync (`eth_sendRawTransactionSync`) / mera passkey / x402 facilitator: hangisi çekirdek döngüye gerçekten şart? (süs olarak ekleme) @şef
- [ ] `docs/VIDEO_SENARYOSU.md` fikir boşluklarını doldur, 15:30 ön koşul listesi @qa-pitch-agent
- [ ] README: "Disclosed Earlier Work" bölümü (taslak [[VIDEO_SENARYOSU]]) + problem/adres/tx/ölçüm @qa-pitch-agent
- [ ] ~13:15 Çekirdek kontrat + fuzz testleri + deploy @contract-agent
- [ ] Ana ekran + mobil aydınlık UI; ilk metinler insan dilinde, AI şablonu değil @frontend-agent
- [ ] `/api/relay` (nonce kuyruğu, min bakiye, rate limit) @frontend-agent
- [ ] tx -> onay ms sayacı + MonadVision linki ekranda (videoda görünecek) @frontend-agent
- [ ] Faucet: relayer cüzdanına >= 10 MON (blitz.devnads.com) @şef
- [ ] `scripts/e2e.ts` canlı testnet testi (~14:30) @qa-pitch-agent
- [ ] 14:00 kesme kontrolü: çekirdek döngü gerçek tx ile çalışıyor mu? @şef
- [ ] **15:30 KOD DONDURMA** @şef
- [ ] 15:30-16:15 90 sn video çekimi (yedek çekim dahil) + repo + teslim; teslim sırası = demo sırası, erken at @şef
- [ ] (opsiyonel) Vercel deploy + QR @frontend-agent

## Yapılıyor



## Denetimde



## Bitti

- [x] Ping testnet deploy + Sourcify verify (exact_match) + ABI export @contract-agent ([[03_TESTNET_LOG]])
- [x] CLAUDE.md Şef Anayasası + AGENTS.md @şef
- [x] `.claude/agents/` 3 ajan tanımı @şef
- [x] Skill kurulumu: monad-development, frontend-design, vercel react + web-design, solidity-skills plugin @şef
- [x] Obsidian docs yapısı (00-03) @şef
- [x] contracts/ web/ scripts/ iskeleti (forge test + npm run build doğrulaması) @şef

%% kanban:settings
```
{"kanban-plugin":"basic"}
```
%%

Bağlantılar: [[00_DASHBOARD]] · [[01_MIMARI_VE_AJANLAR]] · [[03_TESTNET_LOG]] · [[MONAD_PLAYBOOK]]
