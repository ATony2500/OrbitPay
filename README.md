# OrbitPay

**Intelligent Global Payments for African Businesses**

OrbitPay is a Stellar-powered payment platform for African freelancers, remote workers and small businesses. It lets users receive international payments in USDC, create payment-linked invoices, automate reconciliation with AI, and settle freelance agreements through Soroban smart contracts.

Built for the **Stellar Hacks: Full Orbit** hackathon (DoraHacks, deadline December 29, 2026).

---

## Live demo

> **Web app:** `http://localhost:3000` (run locally — see setup below)  
> **API:** `http://localhost:3001/api/v1/health`

---

## Stellar Testnet verifications

| Item | Value |
|------|-------|
| Network | Stellar Testnet |
| Demo payment tx hash | *(submitted with the DoraHacks entry)* |
| Stellar Expert (tx) | `https://stellar.expert/explorer/testnet/tx/<hash>` |
| Escrow contract ID | *(submitted with the DoraHacks entry)* |
| Stellar Expert (contract) | `https://stellar.expert/explorer/testnet/contract/<id>` |

All transaction hashes and the Soroban contract ID are included in the DoraHacks submission form.

---

## What it does

**Core payment journey** (fully working on Stellar Testnet):

1. Connect Freighter wallet — challenge-response authentication, no password
2. Create an invoice — auto-numbered, with shareable payment link and QR code
3. Client pays — unsigned XDR built server-side, signed in Freighter, submitted to Horizon
4. Backend verifies — amount, USDC issuer, and recipient checked on-chain before confirming
5. Invoice marked paid automatically

**Smart escrow** (Soroban contract):

- Payer funds the contract with the agreed total
- Payer approves each milestone on-chain
- Payee claims released funds — the contract enforces every rule
- No third-party control; refund only possible before any approval

**AI features**:

- Invoice text extraction — paste any invoice, review extracted fields, save
- Payment reconciliation — matches a tx hash to pending invoices by amount, asset, and recipient
- Financial assistant — answers questions about payment activity using controlled DB queries

**Mobile app** (Expo):

- Live balance display
- Recent payment feed
- Invoice list with status filters
- Profile and wallet management

---

## Technology stack

| Layer | Technology |
|-------|-----------|
| Web frontend | Next.js 15, TypeScript, Tailwind CSS |
| Mobile | Expo 53, React Native |
| Backend API | NestJS, TypeScript |
| Database | PostgreSQL, Prisma ORM |
| Blockchain | Stellar SDK, Horizon API |
| Smart contracts | Soroban, Rust |
| Wallet | Freighter browser extension |
| AI | OpenAI-compatible LLM API (rule-based fallback if key not set) |
| Monorepo | Turborepo |

---

## Repository structure

```
orbitpay/
├── apps/
│   ├── web/          Next.js 15 web application
│   ├── api/          NestJS REST API (37 TypeScript files)
│   └── mobile/       Expo React Native app
├── packages/
│   └── shared/       Shared types, Stellar constants, money utilities
├── contracts/
│   └── escrow/       Soroban escrow contract (Rust, 8 unit tests)
├── database/
│   └── schema.prisma 11-table PostgreSQL schema
├── docs/
│   ├── architecture.md
│   ├── api.md
│   ├── security.md
│   ├── contract-deploy.md
│   └── demo-script.md
└── scripts/
    └── healthcheck.ts  Automated API endpoint verification
```

---

## Quick start

### Prerequisites

- Node.js ≥ 20
- PostgreSQL 15+
- [Freighter wallet](https://www.freighter.app/) browser extension (Stellar Testnet mode)

### Install and run

```bash
git clone https://github.com/ATony2500/OrbitPay.git
cd OrbitPay
npm install

cp .env.example .env
# Edit .env: set DATABASE_URL and JWT_SECRET at minimum

cd apps/api
npx prisma migrate dev --name init
cd ../..

npm run dev
```

| Service | URL |
|---------|-----|
| Web app | http://localhost:3000 |
| API | http://localhost:3001/api/v1 |
| API health | http://localhost:3001/api/v1/health |

### Verify the API

```bash
npm run healthcheck
```

---

## Escrow contract

The Soroban contract is in `contracts/escrow/`. It enforces milestone-based payment release on-chain.

```bash
cd contracts/escrow
make test     # Run 8 unit tests
make deploy SOURCE=mykey   # Deploy to testnet (requires Stellar CLI + Rust)
```

See [`docs/contract-deploy.md`](docs/contract-deploy.md) for full instructions.

**Contract functions:**

| Function | Caller | Description |
|----------|--------|-------------|
| `initialize` | Payer | Set up payer, payee, token |
| `add_milestone` | Payer | Define deliverable + amount |
| `fund_escrow` | Payer | Lock total in contract |
| `approve_milestone` | Payer | Confirm milestone complete |
| `release_funds` | Payee | Claim approved payment |
| `refund` | Payer | Return funds (pre-approval only) |
| `get_escrow` | Anyone | Read current state |

---

## Security

- Wallet authentication: Ed25519 challenge-response — no passwords stored
- Transaction signing: always in Freighter, never on the server
- USDC verification: checked by **both** asset code and issuer address
- Monetary values: `Decimal(18,7)` throughout — no floating-point
- Idempotency keys on every payment — no double-processing
- AI never signs transactions or accesses wallet keys

Full details in [`docs/security.md`](docs/security.md).

---

## Demo walkthrough

See [`docs/demo-script.md`](docs/demo-script.md) for a step-by-step guide covering all five judging-relevant scenarios in under 5 minutes.

---

## Hackathon

- **Competition:** Stellar Hacks: Full Orbit
- **Submission:** [dorahacks.io/hackathon/stellar-hacks-full-orbit](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail)
- **Deadline:** December 29, 2026
- **Prize pool:** $10,000 in XLM (top 10 projects)

---

## Development stages

| Stage | Description | Status |
|-------|-------------|--------|
| 1 | Monorepo architecture | ✅ |
| 2 | Stellar wallet integration, JWT auth | ✅ |
| 3 | USDC payment engine, invoices | ✅ |
| 4 | Soroban escrow smart contract | ✅ |
| 5 | AI reconciliation, mobile screens | ✅ |
| 6 | Testing, docs, submission | ✅ |

---

## License

MIT
