# OrbitPay

**Intelligent Global Payments for African Businesses**

A Stellar-powered payment platform that helps African freelancers, remote workers and small businesses receive international payments, manage invoices, automate payment reconciliation with AI, and settle freelance agreements through Soroban smart contracts.

Built for **Stellar Hacks: Full Orbit** hackathon (deadline: December 29, 2026).

---

## What it does

- **Receive international payments** in USDC via Stellar
- **Generate payment links and QR codes** from invoices
- **Verify every payment on-chain** using transaction hashes
- **Settle milestone agreements** through a Soroban escrow contract
- **Reconcile invoices with AI** — matches payments to invoice records
- **Works on web and mobile** — shared backend, same payment engine

---

## Technology stack

| Component       | Technology                              |
|-----------------|-----------------------------------------|
| Web             | Next.js 15 + TypeScript + Tailwind CSS  |
| Mobile          | Expo 53 + React Native                  |
| Backend API     | NestJS + TypeScript                     |
| Database        | PostgreSQL + Prisma ORM                 |
| Blockchain      | Stellar (Horizon API + Soroban)         |
| Smart contracts | Rust + Soroban SDK                      |
| Wallet          | Freighter browser extension             |
| AI              | LLM API                                 |
| Monorepo        | Turborepo                               |

---

## Getting started

### Prerequisites

- Node.js ≥ 20
- npm ≥ 10
- PostgreSQL 15+
- [Freighter wallet](https://www.freighter.app/) browser extension

### 1. Clone and install

```bash
git clone https://github.com/ATony2500/OrbitPay.git
cd OrbitPay
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your database URL, JWT secret, and API keys
```

### 3. Set up the database

```bash
cd apps/api
npx prisma migrate dev --name init
npx prisma generate
```

### 4. Run the full stack

```bash
# From the repo root — starts web, API, and shared package watcher in parallel
npm run dev
```

| Service    | URL                       |
|------------|---------------------------|
| Web app    | http://localhost:3000     |
| API        | http://localhost:3001/api/v1 |
| API health | http://localhost:3001/api/v1/health |

---

## Project structure

```
orbitpay/
├── apps/
│   ├── web/          Next.js web application
│   ├── api/          NestJS REST API
│   └── mobile/       Expo mobile application
├── packages/
│   └── shared/       Shared types, constants, utilities
├── contracts/
│   └── escrow/       Soroban escrow smart contract (Rust)
├── database/
│   └── schema.prisma Database schema
└── docs/
    ├── architecture.md
    ├── api.md
    └── security.md
```

---

## Stellar network

OrbitPay runs on **Stellar Testnet** for development and hackathon demonstration.

- Network: Stellar Testnet
- Asset: USDC (testnet issuer verified by address)
- Smart contracts: Soroban Testnet
- Explorer: [stellar.expert/explorer/testnet](https://stellar.expert/explorer/testnet)

USDC is verified by both asset code and issuer address. The application never accepts an asset solely because its code matches.

---

## Soroban escrow contract

The escrow contract holds funds for a freelance agreement and releases them milestone by milestone.

**Contract functions:**

| Function           | Description                              |
|--------------------|------------------------------------------|
| `initialize`       | Set up payer, payee, and token           |
| `add_milestone`    | Add a payment milestone                  |
| `fund_escrow`      | Payer deposits agreed total              |
| `approve_milestone`| Client approves a completed milestone    |
| `release_funds`    | Release approved milestone to payee      |
| `refund`           | Refund to payer (before any approvals)   |
| `get_escrow`       | Read current contract state              |

**Deploy to testnet:**

```bash
# Requires Stellar CLI and Rust with wasm32-unknown-unknown target
cd contracts/escrow
stellar contract build
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/orbitpay_escrow.wasm \
  --network testnet \
  --source <your-account>
```

---

## Security

- Wallet authentication uses challenge-response (Ed25519 signature verification).
- The application **never** collects wallet secret keys or recovery phrases.
- All transaction signing happens in the user's Freighter wallet.
- USDC verified by issuer address, not just asset code.
- Monetary values stored as `Decimal(18,7)` — never floating-point.
- Idempotency keys prevent duplicate payment processing.
- Rate limiting: 100 requests/minute.

See [docs/security.md](docs/security.md) for the full security model.

---

## Development roadmap

| Stage | Description                        | Status     |
|-------|------------------------------------|------------|
| 1     | Monorepo + architecture setup      | ✅ Complete |
| 2     | Stellar wallet integration         | Upcoming   |
| 3     | USDC payment engine + invoices     | Upcoming   |
| 4     | Soroban escrow smart contract      | Upcoming   |
| 5     | AI reconciliation + mobile         | Upcoming   |
| 6     | Testing + deployment               | Upcoming   |
| 7     | Submission                         | Dec 29     |

---

## Hackathon

- **Competition:** Stellar Hacks: Full Orbit
- **Submission:** [dorahacks.io/hackathon/stellar-hacks-full-orbit](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail)
- **Deadline:** December 29, 2026
- **Prize pool:** $10,000 in XLM

---

## License

MIT
