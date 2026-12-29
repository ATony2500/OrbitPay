# OrbitPay

**Intelligent Global Payments for African Businesses**

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D20.0.0-green.svg)
![Network](https://img.shields.io/badge/network-Stellar%20Testnet-blueviolet.svg)
![Stack](https://img.shields.io/badge/stack-Next.js%2015%20%2B%20NestJS-black.svg)

OrbitPay is a Stellar-powered payment platform for African freelancers, remote workers, and small businesses. It enables receiving international payments in USDC, creating payment-linked invoices, automating reconciliation with AI, and settling freelance agreements through Soroban smart contracts.

Built for the **Stellar Hacks: Full Orbit** hackathon — DoraHacks, December 2026.

---

## What it does

**Core payment flow** — live on Stellar Testnet:

1. Connect a Freighter wallet via Ed25519 challenge-response (no password)
2. Create an invoice — auto-numbered, with a shareable payment link and QR code
3. Client pays — the server builds an unsigned XDR, the user signs it in Freighter and submits to Horizon
4. Server verifies the transaction on-chain (amount, USDC issuer, recipient) then marks the invoice paid

**Soroban escrow** — on-chain milestone enforcement:

- Payer locks the full amount in a deployed smart contract
- Payer approves each milestone on-chain
- Payee claims released funds directly from the contract — no third-party override possible
- Refund is only available before any milestone is approved

**AI features** — off-chain, backed by real database queries:

- Extract structured invoice fields from free-form text; user reviews before saving
- Reconcile a Stellar tx hash to pending invoices by amount, asset, and recipient
- Financial assistant that answers questions about payment history; cannot sign or submit transactions

**Mobile app** — Expo / React Native:

- Live Stellar account balance
- Recent payment feed
- Invoice list with status filters
- Profile and wallet management

---

## What is on-chain vs off-chain

| Data | Where |
|------|-------|
| USDC payment transactions | ✅ Stellar Testnet — verifiable by tx hash on [Stellar Expert](https://stellar.expert/explorer/testnet) |
| Escrow fund / approve / release calls | ✅ Soroban contract on Stellar Testnet |
| Invoice records, user profiles, payment history | 📋 PostgreSQL (application database) |
| Milestone descriptions and status labels | 📋 PostgreSQL (mirrored from on-chain state for display) |
| AI outputs | 📋 Returned to user for review; never auto-saved |

---

## Architecture

```mermaid
graph TD
    Browser["Browser\n(Next.js 15)"]
    Mobile["Mobile\n(Expo)"]
    API["NestJS API\n:3001"]
    DB["PostgreSQL\n(Prisma ORM)"]
    Horizon["Stellar Horizon\n(Testnet)"]
    Soroban["Soroban RPC\n(Testnet)"]
    Freighter["Freighter Wallet\n(Browser extension)"]

    Browser -->|"HTTPS /api/v1/*"| API
    Mobile -->|"HTTPS /api/v1/*"| API
    API -->|"Read/write\napplication state"| DB
    API -->|"Verify tx,\nfetch balances"| Horizon
    API -->|"Build XDRs,\nread contract state"| Soroban
    Browser -->|"Sign transactions\n& challenges"| Freighter
    Freighter -->|"Submit signed tx"| Horizon
```

The server never holds private keys. It builds unsigned transaction XDRs, returns them to the browser, the user signs in Freighter, submits to Horizon, and reports the tx hash back for server-side verification.

---

## Stack

| Layer | Technology |
|-------|-----------|
| Web | Next.js 15, TypeScript, Tailwind CSS |
| Mobile | Expo SDK 58, React Native |
| API | NestJS 11, TypeScript |
| Database | PostgreSQL 15, Prisma ORM |
| Blockchain | Stellar SDK, Horizon API |
| Smart contracts | Soroban, Rust |
| Wallet | Freighter browser extension |
| AI | OpenAI-compatible API (graceful fallback if key absent) |
| Monorepo | Turborepo, npm workspaces |

---

## Repository structure

```
orbitpay/
├── apps/
│   ├── web/          Next.js 15 web app
│   ├── api/          NestJS REST API
│   └── mobile/       Expo React Native app
├── packages/
│   └── shared/       Shared types, Stellar constants, money utilities
├── contracts/
│   └── escrow/       Soroban escrow contract (Rust)
├── docs/
│   ├── architecture.md   System design
│   ├── api.md            REST API reference
│   ├── setup.md          Local development guide
│   ├── security.md       Security model
│   ├── contract-deploy.md Soroban deployment
│   └── demo-script.md    Hackathon demo walkthrough
└── scripts/
    └── healthcheck.ts    Automated endpoint verification
```

---

## Local development

### Prerequisites

- Node.js ≥ 20
- PostgreSQL 15+
- [Freighter](https://www.freighter.app/) browser extension — set to **Testnet** mode

### Install

```bash
# Linux / macOS
git clone https://github.com/ATony2500/OrbitPay.git
cd OrbitPay
npm install
```

```powershell
# Windows (PowerShell)
git clone https://github.com/ATony2500/OrbitPay.git
cd OrbitPay
npm install
```

> The `.npmrc` at the root sets `legacy-peer-deps=true` to handle peer conflicts from blockchain packages. If the install still fails, run `npm install --legacy-peer-deps`.

### Configure

```bash
# Linux / macOS
cp .env.example .env
```

```powershell
# Windows
Copy-Item .env.example .env
```

Minimum required values in `.env`:

```env
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/orbitpay_dev"
JWT_SECRET="a-random-secret-at-least-32-characters"
STELLAR_NETWORK="testnet"
PORT=3001
NODE_ENV="development"
WEB_URL="https://localhost:3000"
```

### Database

```bash
npx prisma db push --schema apps/api/prisma/schema.prisma
```

### Run

```bash
npm run dev
```

Starts the web app, API, mobile bundler, and shared package watcher in parallel via Turborepo.

| Service | URL |
|---------|-----|
| Web | http://localhost:3000 |
| API | http://localhost:3001/api/v1 |
| API health | http://localhost:3001/api/v1/health |

### HTTPS for Freighter

`npm run dev` starts the web app on plain HTTP. The Freighter wallet extension requires HTTPS to sign messages. If you see a "website connection is not secure" error, start the web app separately with HTTPS:

```bash
# Linux / macOS
cd apps/web && npx next dev --experimental-https --port 3000
```

```powershell
# Windows
cd apps\web; npx next dev --experimental-https --port 3000
```

This generates a local certificate via `mkcert` on first run. Accept the browser certificate warning with **Advanced → Proceed to localhost**. The API continues running on HTTP at `:3001` — only the browser-facing app needs HTTPS.

---

## Escrow contract

```bash
cd contracts/escrow
make test                   # Run unit tests
make deploy SOURCE=mykey    # Deploy to Testnet (requires Stellar CLI and Rust)
```

See [`docs/contract-deploy.md`](docs/contract-deploy.md) for full instructions.

| Function | Caller | Effect |
|----------|--------|--------|
| `initialize` | Payer | Store payer, payee, token addresses |
| `add_milestone` | Payer | Record deliverable and amount |
| `fund_escrow` | Payer | Lock tokens in contract |
| `approve_milestone` | Payer | Mark milestone complete on-chain |
| `release_funds` | Payee | Transfer approved tokens to payee |
| `refund` | Payer | Return all tokens (pre-approval only) |
| `get_escrow` | Anyone | Read current contract state |

---

## Security

- **Auth:** Ed25519 challenge-response — Freighter signs `SHA-256("Stellar Signed Message:\n" + challenge)`; server verifies against the public key. No passwords stored.
- **Signing:** Always in Freighter. The server never sees a private key.
- **USDC:** Verified by both asset code and issuer address — not just the ticker.
- **Precision:** All monetary values stored as `Decimal(18,7)`. No floating-point arithmetic.
- **Idempotency:** Every payment operation has an idempotency key — no double-processing.
- **AI:** Cannot sign transactions, cannot access wallet keys, never saves output without user confirmation.

See [`docs/security.md`](docs/security.md) for the full security model.

---

## Stellar Testnet

| Item | Value |
|------|-------|
| Network | Stellar Testnet |
| Horizon | https://horizon-testnet.stellar.org |
| Soroban RPC | https://soroban-testnet.stellar.org |
| Demo tx hash | *(included in DoraHacks submission)* |
| Escrow contract ID | *(included in DoraHacks submission)* |

---

## Docs

| File | Contents |
|------|----------|
| [`docs/architecture.md`](docs/architecture.md) | System layers and design decisions |
| [`docs/api.md`](docs/api.md) | Full REST API reference |
| [`docs/setup.md`](docs/setup.md) | Detailed local dev setup and troubleshooting |
| [`docs/security.md`](docs/security.md) | Security model and threat considerations |
| [`docs/contract-deploy.md`](docs/contract-deploy.md) | Soroban contract deployment |
| [`docs/demo-script.md`](docs/demo-script.md) | 5-minute hackathon demo walkthrough |

---

## Hackathon

| | |
|-|-|
| Competition | Stellar Hacks: Full Orbit |
| Platform | DoraHacks |
| Deadline | December 29, 2026 |
| Prize pool | $10,000 in XLM — top 10 projects |

---

## License

MIT
