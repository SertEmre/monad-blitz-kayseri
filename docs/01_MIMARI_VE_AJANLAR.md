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
  S --> Q[qa-pitch-agent agy2]
  C --> CD[/contracts/]
  F --> WD[/web/]
  Q --> SD[/scripts/e2e.ts, README, docs/pitch/]
  S --> DD[/docs/ + CLAUDE.md/]
```

## Ajan / hesap / skill
| Ajan | Hesap | Klasör | Skill'ler |
|---|---|---|---|
| contract-agent | hesap2 (Claude Code) | `contracts/` | monad-development, solidity-skills plugin |
| frontend-agent | hesap3 (Claude Code) | `web/` | frontend-design, vercel-react-best-practices, web-design-guidelines |
| qa-pitch-agent | agy2 (Antigravity) | `scripts/e2e.ts`, README, `docs/pitch/` | monad-development (okuma) |
Kurallar: `CLAUDE.md` · Tanımlar: `.claude/agents/` · Bilgi: [[MONAD_PLAYBOOK]]

## Karar günlüğü
| Tarih | Karar | Gerekçe |
|---|---|---|
| 2026-12-19 | Stack: Foundry + Next.js App Router/TS/Tailwind + viem >= 2.40 + `/api/relay` + Vercel | Playbook §3.1; üç referans proje aynı stack |
| 2026-12-19 | Ajan dağılımı: contract=hesap2, frontend=hesap3, qa-pitch=agy2; `Belirsiz` hesaplar kullanılmaz | Klasör bazlı sahiplik, çakışma yok |
| 2026-12-19 | Skill seti sınırlı: monad-development, solidity-skills, frontend-design, vercel react + web-design; Karpathy kuralları CLAUDE.md'de özet | Context şişmesini önle |
| 2026-12-19 | Doğrulama birincil: Sourcify; `agents.devnads.com` yalnız isteğe bağlı yedek | Üçüncü taraf servis, playbook geçerli |
| (yarın) | Fikir seçimi (playbook §4) | 3 soru + 10 sn katılım testi |

Bağlantılar: [[00_DASHBOARD]] · [[02_GOREV_PANOSU]] · [[03_TESTNET_LOG]] · [[MONAD_PLAYBOOK]]
