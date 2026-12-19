---
tags: [mimari, ajanlar]
---
# 01 MİMARİ VE AJANLAR

## Mimari
```mermaid
flowchart LR
  U[Kullanıcı telefonu] --> W[web Next.js mobil UI]
  W -->|imzalı istek| R[/api/relay sunucu relayer/]
  R -->|sendRawTransactionSync| M[(Monad Testnet 10143 App kontratı)]
  W -->|view okuma, eth_call| M
  M -->|view state| W
  R -.yedek RPC.-> A[Ankr RPC]
```

## Ajanlar -> klasörler
```mermaid
flowchart TB
  S[Şef claude-ana] --> C[contract-agent hesap2]
  S --> F[frontend-agent hesap3]
  S --> Q[qa-pitch-agent agy2: 90 sn video + README + e2e]
  C --> CD[/contracts/]
  F --> WD[/web/]
  Q --> SD[/scripts/e2e.ts, README, docs/VIDEO_SENARYOSU.md]
  S --> DD[/docs/ + CLAUDE.md/]
```

## Ajan / hesap / skill
| Ajan | Hesap | Klasör | Skill'ler |
|---|---|---|---|
| contract-agent | hesap2 (Claude Code) | `contracts/` | monad-development, solidity-skills plugin |
| frontend-agent | hesap3 (Claude Code) | `web/` | frontend-design, vercel-react-best-practices, web-design-guidelines |
| qa-pitch-agent | agy2 (Antigravity) | `scripts/e2e.ts`, `README.md`, `docs/VIDEO_SENARYOSU.md` (90 sn video senaryosu; slayt/pitch deck yok) | monad-development (okuma) |
Kurallar: `CLAUDE.md` · Tanımlar: `.claude/agents/` · Bilgi: [[MONAD_PLAYBOOK]]

## Karar günlüğü
| Tarih | Karar | Gerekçe |
|---|---|---|
| 2026-12-19 | Stack: Foundry + Next.js App Router/TS/Tailwind + viem >= 2.40 + `/api/relay` + Vercel | Playbook §3.1; üç referans proje aynı stack |
| 2026-12-19 | Ajan dağılımı: contract=hesap2, frontend=hesap3, qa-pitch=agy2; `Belirsiz` hesaplar kullanılmaz | Klasör bazlı sahiplik, çakışma yok |
| 2026-12-19 | Skill seti sınırlı: monad-development, solidity-skills, frontend-design, vercel react + web-design; Karpathy kuralları CLAUDE.md'de özet | Context şişmesini önle |
| 2026-12-19 | Doğrulama birincil: Sourcify; `agents.devnads.com` yalnız isteğe bağlı yedek | Üçüncü taraf servis, playbook geçerli |
| 2026-12-19 | Resmi kurallar işlendi: freeze 16:30, kod dondurma 15:30, teslim = repo + testnet kontrat + ≤90 sn video, slayt yok | Organizatör açılış sunumu (PDF) + kullanıcı notu; playbook'u ezer |
| 2026-12-19 | Puan: jüri %80 (Execution 24, On-chain 20, Problem 16, Özgünlük 12, Sunum 8) + %20 topluluk; 3 kapı (etkinlikte yapıldı, testnet kontrat, honest pitch) | PDF |
| 2026-12-19 | qa-pitch-agent artık 2 dk pitch değil 90 sn video senaryosu + README + e2e yazar; README'de "Disclosed Earlier Work" (d72c2a6, 9f1bd10, 09327da, Ping 0xe8c8…B201) | Build-it-here kuralı |
| 2026-12-19 | Kapsam kesme saati 14:00 (eski 15:30) | 15:30 artık dondurma; geriye test+README+çekim için süre kalmalı |
| 2026-12-19 | Ürün: web app, kullanıcı+yaratıcı finansal mekaniği, insan dilinde arayüz metni; araç adayları sync/mera/x402 (fikir gelince seçilir) | Kullanıcı kararı |
| (şimdi) | Fikir seçimi: [[00_DASHBOARD]] 5 soruluk filtre + 3 jüri sorusu | Fikir kilidi ~12:15 |

Bağlantılar: [[00_DASHBOARD]] · [[02_GOREV_PANOSU]] · [[03_TESTNET_LOG]] · [[MONAD_PLAYBOOK]]
