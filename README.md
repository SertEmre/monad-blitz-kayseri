# Kefalet

*Senet yok, noter yok. Kefilin var.*

A guarantee-based micro-loan on Monad Testnet. A borrower puts down 15% as collateral, someone who knows them (the guarantor) lends the money, and the contract handles installments, the collateral and the borrower's public track record. Built solo at Monad Blitz Kayseri, 19 Dec 2026.

- **Contract:** `0xa3f50a261E836B8572833429469203c4fCd00bC9` on Monad Testnet (chainId 10143) — [MonadVision](https://testnet.monadvision.com/address/0xa3f50a261E836B8572833429469203c4fCd00bC9) · [Sourcify](https://sourcify-api-monad.blockvision.org/v2/contract/10143/0xa3f50a261E836B8572833429469203c4fCd00bC9)
- **Demo video:** `<VIDEO_LINK>`

## The problem

In Kayseri, like in much of Turkey, small money moves on trust: a shopkeeper lends to a cousin, a friend co-signs for a friend. It works because everyone knows everyone, and it breaks the same way: the lender has no paper, no record, and no leverage except awkwardness. The person who pays back every time gets nothing for it — next time they start from zero. And people who cannot get a bank loan are exactly the ones who rely on this.

Kefalet takes that habit and gives it a spine. The collateral is locked in a contract, not in someone's drawer. Installments are tracked by code. Whoever pays on time builds a record that anyone can read, and that record makes the next loan cheaper.

Honest scope: this is a testnet prototype using native MON, not a bank. See [Known limitations](#known-limitations).

## How it works

1. **Borrower asks** for a loan (e.g. 10 MON, 3 installments) and locks **15% as collateral**. They can name a specific guarantor or leave it open.
2. **Guarantor funds it** by sending the principal. The borrower receives the principal minus a **2% protocol fee**. Before funding, the guarantor can see the borrower's record: reputation, number of defaults, number of distinct guarantors who have been repaid.
3. **Borrower repays** in installments, or all at once with one transaction ("Tümünü öde"). Each payment goes straight to the guarantor. Anyone may pay on a borrower's behalf; the credit goes to the borrower.
4. **When it is fully repaid**, the collateral goes back and the borrower earns **+1 reputation** (only once per guarantor, only for principals ≥ 0.05 MON).
5. **If a due date plus a short grace period passes** (`max(10 s, interval/10)`), anyone can report the default. The collateral is split **95% to the guarantor, 5% to whoever reported**, and the borrower's reputation drops by 2. The default stays on their public record permanently.

**Price follows reputation:** premium = `max(2%, 10% − 2% × reputation)`. Reputation 0 pays 10%, 1 pays 8%, 2 pays 6%, 3 pays 4%, 4 or more pays 2%. The premium is locked when the loan is requested and is flat (not dependent on the term). A negative reputation does not raise the premium above 10%; the deterrent there is the visible record.

## Numbers

Loan of **10 MON**, 3 installments (matches `docs/MIMARI_KEFALET.md` §4 and the contract's `quote()`):

| | Reputation 0 (10%) | Reputation 3 (4%) |
|---|---|---|
| Collateral locked | 1.5 | 1.5 |
| Protocol fee (2% of principal) | 0.2 | 0.2 |
| Borrower receives | 9.8 | 9.8 |
| Premium / total owed | 1.0 / 11.0 | 0.4 / 10.4 |
| Installment | 3.667 | 3.467 |
| Happy path: borrower's total cost / guarantor earns | 1.2 / +1.0 | 0.6 / +0.4 |
| Default after 1 paid installment: guarantor loses / reporter gets / borrower nets | 4.908 / 0.075 / +4.633 | 5.108 / 0.075 / +4.833 |

The demo uses **0.5 MON**: collateral 0.075, fee 0.01, borrower receives 0.49, premium 0.05, total 0.55.

Measured on-chain numbers (send → receipt, gas) are in [`docs/03_TESTNET_LOG.md`](docs/03_TESTNET_LOG.md). Only measured values are quoted here.

## Why on-chain, why Monad

**Why on-chain.** The money is the escrow. A server and a database can show who owes what, but they cannot hold the collateral, pay the guarantor automatically, or keep a record nobody can quietly edit. If a company ran this, every user would have to trust that company with their deposits and their history. The contract replaces that third party, and the record (`profileOf(address)`) is readable by any other app.

**Why Monad.** Low gas makes small installments worth sending, and `eth_sendRawTransactionSync` returns the full receipt in one call, so the screen shows the result of each action immediately. Every action in the UI displays "makbuz: N ms", measured from signing to receipt: sample measurements `<ms>` (see the testnet log). To be straight about it: a 60-second installment does not strictly *need* 400 ms blocks. What Monad gives us here is cheap transactions and an interface that answers instantly.

## Live deployment

| | |
|---|---|
| Kefalet | `0xa3f50a261E836B8572833429469203c4fCd00bC9` · [MonadVision](https://testnet.monadvision.com/address/0xa3f50a261E836B8572833429469203c4fCd00bC9) · [Sourcify](https://sourcify-api-monad.blockvision.org/v2/contract/10143/0xa3f50a261E836B8572833429469203c4fCd00bC9) |
| Deploy tx | [`0xd26dae7629f1606fb8d73922110209f6058a86e621ae9ece7b9284e8b6614664`](https://testnet.monadvision.com/tx/0xd26dae7629f1606fb8d73922110209f6058a86e621ae9ece7b9284e8b6614664) |
| Loan request tx | `<REQUEST_TX_HASH>` |
| Fund tx | `<FUND_TX_HASH>` |
| Repay-all tx | `<REPAY_TX_HASH>` |
| Report-default tx | `<DEFAULT_TX_HASH>` |

## Run it locally

Requirements: Foundry ≥ 1.8.0, Node 20+.

```bash
# contract tests
cd contracts && forge test

# web app
cd web && npm ci && npm run dev      # http://localhost:3000
```

Environment variables for the web app (`web/.env.local`):

| Variable | Meaning |
|---|---|
| `NEXT_PUBLIC_KEFALET_ADDRESS` | Deployed contract address (overrides the address in the generated ABI file) |
| `NEXT_PUBLIC_RPC_URLS` | Comma-separated RPC list; default is the official testnet RPC with an Ankr fallback; the deployed setup lists Ankr, dRPC and Thirdweb first |

Deploy (needs a root `.env` with `PRIVATE_KEY` and `TREASURY_ADDRESS`, where the treasury is a different address from the deployer):

```bash
npm ci                        # repo root, for the ABI export script
bash scripts/deploy-kefalet.sh
```

The script builds, deploys with gas estimate ×1.1, verifies on Sourcify and exports the ABI to `web/lib/`.

### How to demo with MetaMask (default)

1. Install MetaMask. Create **two accounts** in it: one for the borrower (Borçlu), one for the guarantor (Kefil). The same address cannot be both (`SelfGuarantee`).
2. Load test MON into both from the faucet (`https://blitz.devnads.com` or the official Monad faucet). The guarantor needs principal + gas, the borrower needs 15% collateral + gas.
3. Open the app and press **"MetaMask'a bağlan"**. If Monad Testnet (chainId 10143) is not in MetaMask, the app asks MetaMask to add it (RPC from `NEXT_PUBLIC_RPC_URLS` plus the official RPC, explorer MonadVision) and to switch to it.
4. With the borrower account selected, open a request in "Kredi al" and approve it in MetaMask. Switch to the guarantor account **in MetaMask**; the app follows the active account and reloads everything. In "Kefil ol", fund the request. Switch back to pay installments.
5. Every transaction is signed in MetaMask with real test MON and shows a MonadVision link.

**Quick-try fallback:** in the account sheet choose **"Hızlı deneme"** for the in-browser burner wallets (two keys in `localStorage`, Borçlu/Kefil switch, key export/import). This is also the automatic mode when no MetaMask is installed.

## Known limitations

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

## Disclosed Earlier Work

The following was created the night before the event and contains **no product logic**; it is only scaffolding:

- `d72c2a6` – project rules, agent definitions, docs/Obsidian boards
- `9f1bd10` – Foundry + Next.js + viem boilerplate skeleton
- `09327da` – `Ping`, a trivial test contract deployed to Monad Testnet and verified on Sourcify (`0xe8c83Ff336f02ef5CecC15f27476d23e4c0dB201`) to check the toolchain and RPC

Everything else — the Kefalet contract and its tests, the web app, the deploy scripts and the demo — was written during Monad Blitz Kayseri on 19 Dec 2026 (see `git log`: the first Kefalet-related commit is `09fe263`, 13:50). Standard open-source libraries (viem, Next.js, Foundry, etc.) are used as dependencies.

## Team and tools

Solo entry (Emre). The code was written with **Claude Code**, using several Claude agents with separate roles (architecture and critique, contract, frontend, docs/QA) coordinated by one orchestrating session. Each agent's work was reviewed by a different agent, and the contract has a Foundry test suite (unit and fuzz tests, including a balance-conservation fuzz). The product idea, decisions and demo are Emre's. Documentation of the process is in `docs/`.
