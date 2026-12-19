<div align="center">

# 🤝 Kefalet

**_Senet yok, noter yok. Kefilin var._**
Guarantee-based micro-loans on Monad. Collateral in a contract, reputation on-chain.

![Monad Testnet](https://img.shields.io/badge/Monad-Testnet%2010143-6E54FF?style=flat-square)
![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636?style=flat-square&logo=solidity)
![Next.js](https://img.shields.io/badge/Next.js-web%20app-000000?style=flat-square&logo=nextdotjs)
![Foundry](https://img.shields.io/badge/Foundry%20tests-40%2F40%20passing-brightgreen?style=flat-square)
![Sourcify](https://img.shields.io/badge/Sourcify-verified-2E7D32?style=flat-square)
![Status](https://img.shields.io/badge/status-hackathon%20prototype-orange?style=flat-square)

[🌐 Live demo](https://kefalet-monad.netlify.app) · [🎬 Video](docs/kefalet-video.mp4) · [📜 Contract](https://testnet.monadvision.com/address/0xa3f50a261E836B8572833429469203c4fCd00bC9) · [✅ Sourcify](https://sourcify-api-monad.blockvision.org/v2/contract/10143/0xa3f50a261E836B8572833429469203c4fCd00bC9)

<img src="docs/img/son-onizleme-desk.png" width="620" alt="Kefalet desktop">
<img src="docs/img/son-onizleme-mob.png" width="190" alt="Kefalet mobile">

</div>

Built solo at **Monad Blitz Kayseri**, 19 Dec 2026. Contract: `0xa3f50a261E836B8572833429469203c4fCd00bC9` (chainId 10143).

## 💡 The idea

- Small money in Turkey moves on trust: a cousin lends, a friend co-signs. No paper, no record, no leverage.
- Kefalet gives that habit a spine: **collateral locked in a contract**, **installments tracked by code**, **a public track record** that makes the next loan cheaper.
- Honest scope: testnet prototype, native MON, not a bank. See [Known limitations](#known-limitations).

## 🔄 How it works

```mermaid
sequenceDiagram
    participant B as Borrower
    participant K as Kefalet contract
    participant G as Guarantor
    participant T as Treasury
    B->>K: request loan + lock 15% collateral
    G->>K: fund principal (sees borrower record first)
    K->>B: principal minus 2% fee
    K->>T: 2% protocol fee
    loop installments
        B->>K: repay installment
        K->>G: pay guarantor
    end
    K->>B: collateral returned, reputation +1, premium drops
    Note over K,G: If a due date plus grace passes, anyone can report default
    K->>G: 95% of collateral
    K->>K: 5% to reporter, borrower reputation -2
```

- Premium is locked at request time and is flat.
- Grace period: `max(10 s, interval/10)`. Reputation +1 only once per guarantor, principal ≥ 0.05 MON.
- Anyone may pay on a borrower's behalf; credit goes to the borrower.

## 📊 Economics

| Parameter | Value |
|---|---|
| Collateral | 15% of principal |
| Premium | `max(2%, 10% − 2% × reputation)` (rep 0 → 10%, 1 → 8%, 2 → 6%, 3 → 4%, 4+ → 2%) |
| Protocol fee | 2% of principal |
| Default split | 95% guarantor / 5% reporter |
| Reputation | +1 on full repayment, −2 on default |

Example, **10 MON**, 3 installments (matches `docs/MIMARI_KEFALET.md` §4 and `quote()`):

| | Reputation 0 (10%) | Reputation 3 (4%) |
|---|---|---|
| Collateral locked | 1.5 | 1.5 |
| Protocol fee | 0.2 | 0.2 |
| Borrower receives | 9.8 | 9.8 |
| Premium / total owed | 1.0 / 11.0 | 0.4 / 10.4 |
| Installment | 3.667 | 3.467 |
| Happy path: borrower cost / guarantor earns | 1.2 / +1.0 | 0.6 / +0.4 |
| Default after 1 paid installment: guarantor loses / reporter gets / borrower nets | 4.908 / 0.075 / +4.633 | 5.108 / 0.075 / +4.833 |

Demo loan is **0.5 MON**: collateral 0.075, fee 0.01, borrower receives 0.49, premium 0.05, total 0.55. Measured numbers: [`docs/03_TESTNET_LOG.md`](docs/03_TESTNET_LOG.md).

## ⚡ Why Monad

- **`eth_sendRawTransactionSync`**: the full receipt comes back in one call, a single-block confirmation.
- **Live "makbuz: N ms" counter** in the UI, measured from signing to receipt (burner) or submission to receipt (MetaMask). See the testnet log for samples.
- **Low fees** make small installments worth sending. (A 60 s installment does not strictly need 400 ms blocks; Monad gives us cheap transactions and an instant UI.)

Why on-chain: the money is the escrow. A server cannot hold collateral, pay the guarantor automatically or keep a record nobody can quietly edit. The record is readable by any app via `profileOf(address)`.

## 🖼️ Gallery

<p align="center">
<img src="docs/img/02-acilis-slogan.png" width="32%" alt="Opening">
<img src="docs/img/09-demo-sicil.png" width="32%" alt="Track record">
<img src="docs/img/12-demo-temerrut.png" width="32%" alt="Default flow">
</p>

## 🧱 Tech stack

| Layer | Tech |
|---|---|
| Contract | Solidity 0.8.24, Foundry (unit + fuzz tests, balance-conservation fuzz) |
| Web | Next.js, TypeScript, viem |
| Wallets | MetaMask (default), in-browser burner wallets ("Hızlı deneme") |
| Chain | Monad Testnet (10143), Sourcify verification |
| Hosting | Netlify |

## 🚀 Quick start

Requirements: Foundry ≥ 1.8.0, Node 20+.

```bash
cd contracts && forge test                 # contract tests
cd web && npm ci && npm run dev            # http://localhost:3000
```

Web env (`web/.env.local`): `NEXT_PUBLIC_KEFALET_ADDRESS` (contract address override), `NEXT_PUBLIC_RPC_URLS` (comma-separated RPC list; default official RPC with Ankr fallback).

Deploy (root `.env` with `PRIVATE_KEY` and `TREASURY_ADDRESS`, treasury ≠ deployer):

```bash
npm ci && bash scripts/deploy-kefalet.sh   # build, deploy, verify on Sourcify, export ABI
```

**Demo with MetaMask:**
1. Create two accounts: Borçlu (borrower) and Kefil (guarantor). Same address cannot be both (`SelfGuarantee`).
2. Fund both from the faucet (`https://blitz.devnads.com` or the official Monad faucet).
3. Press **"MetaMask'a bağlan"**; the app adds/switches to Monad Testnet.
4. Borrower: "Kredi al" → request. Switch account in MetaMask, then "Kefil ol" → fund. Switch back to repay.
5. Every transaction shows a MonadVision link.

**No MetaMask?** Choose **"Hızlı deneme"** for burner wallets (keys in `localStorage`, with export/import).

## 🗂️ Project structure

```
contracts/   Kefalet.sol + Foundry tests (src/, test/, script/)
web/         Next.js app (app/, components/, lib/)
scripts/     deploy-kefalet.sh, export-abi.ts, fund-demo.sh
docs/        architecture, testnet log, video script, kefalet-video.mp4, img/
```

## 🔗 Live deployment

| | |
|---|---|
| Kefalet | `0xa3f50a261E836B8572833429469203c4fCd00bC9` · [MonadVision](https://testnet.monadvision.com/address/0xa3f50a261E836B8572833429469203c4fCd00bC9) · [Sourcify](https://sourcify-api-monad.blockvision.org/v2/contract/10143/0xa3f50a261E836B8572833429469203c4fCd00bC9) |
| Deploy tx | [`0xd26dae7629f1606fb8d73922110209f6058a86e621ae9ece7b9284e8b6614664`](https://testnet.monadvision.com/tx/0xd26dae7629f1606fb8d73922110209f6058a86e621ae9ece7b9284e8b6614664) |
| Demo transactions (request / fund / repay / default) | Hashes and timings in [`docs/03_TESTNET_LOG.md`](docs/03_TESTNET_LOG.md) |

## ⚠️ Known limitations

We would rather you read these here than discover them.

- **A guarantor can lose most of the principal.** If a borrower defaults, the guarantor gets the collateral (95% of 15%), not the loan back. On 10 MON at reputation 0 with nothing repaid, the guarantor loses about **8.6 MON** (10 − 1.425). The real protection is knowing the borrower and seeing their public record, not the collateral.
- **The borrower can profit by running.** In that same case the borrower keeps 9.8 MON and loses 1.5 MON of collateral: a net gain of about **8.3 MON**. The only price is a permanent bad record on that address, and a new address starts clean. Break-even default probability for the guarantor is roughly premium ÷ (loss + premium): about 10% at reputation 0, about 2.3% at reputation 4. "The guarantor earns" is only true if the borrower pays.
- **Sybil attacks are possible.** One person can create fake guarantor addresses to inflate reputation. We limit it (reputation +1 only once per borrower–guarantor pair, min. 0.05 MON principal, max. 3 open loans per borrower, and the profile shows the count of *distinct* guarantors) but address creation is free, so it is a signal, not a defence. Each fake guarantee costs the 2% fee plus the premium, which is the only cost we impose.
- **No recovery after default.** A defaulted loan is terminal; paying late afterwards is not supported.
- **The ms figure means different things per wallet.** With the burner wallet it is signature → receipt (`eth_sendRawTransactionSync`). With MetaMask it is network submission → receipt: the clock starts when MetaMask returns the tx hash and stops when our RPC returns the receipt (polled every 200 ms), so the time you spend in the MetaMask approval window is excluded, and the figure includes up to ~200 ms of polling granularity plus the gap between MetaMask's RPC and ours. The ledger labels each entry with its mode.
- **Burner wallet key lives in the browser.** In "Hızlı deneme" mode the app creates a throwaway wallet stored in `localStorage` (with key export/import). Clearing browser data loses access to any locked collateral. Testnet demo only; do not use it with real funds.
- **Native MON, no stablecoin.** Borrowing a volatile asset is not realistic for real households; a stablecoin version is the obvious next step.
- **Public RPC rate limits.** The testnet RPC returns HTTP 429 under load. The client retries and falls back to Ankr, but it can still be slow.
- **No relayer, no passkey login (mera) yet.** Every user pays their own gas. Passkey login was cut.
- **Open requests never expire.** An old request can still be funded later; the creation time is stored on-chain, but the UI does not yet expire or flag old requests.
- **Testnet, unaudited.** Hackathon contract, no formal audit.

## 📎 Disclosed Earlier Work

The following was created the night before the event and contains **no product logic**; it is only scaffolding:

- `d72c2a6` – project rules, agent definitions, docs/Obsidian boards
- `9f1bd10` – Foundry + Next.js + viem boilerplate skeleton
- `09327da` – `Ping`, a trivial test contract deployed to Monad Testnet and verified on Sourcify (`0xe8c83Ff336f02ef5CecC15f27476d23e4c0dB201`) to check the toolchain and RPC

Everything else — the Kefalet contract and its tests, the web app, the deploy scripts and the demo — was written during Monad Blitz Kayseri on 19 Dec 2026 (see `git log`: the first Kefalet-related commit is `09fe263`, 13:50). Standard open-source libraries (viem, Next.js, Foundry, etc.) are used as dependencies.

## 🤖 AI usage

Solo entry (Emre). Code written with **Claude Code**: several Claude agents with separate roles (architecture and critique, contract, frontend, docs/QA) coordinated by one orchestrating session, each reviewed by a different agent. Product idea, decisions and demo are Emre's. Process docs are in `docs/`.
