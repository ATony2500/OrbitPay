# OrbitPay

**Intelligent Global Payments for African Businesses**

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D20.0.0-green.svg)
![Network](https://img.shields.io/badge/network-Stellar%20Testnet-blueviolet.svg)
![Built with](https://img.shields.io/badge/built%20with-Next.js%2015%20%2B%20NestJS-black.svg)

OrbitPay is a Stellar-powered payment platform for African freelancers, remote workers and small businesses. It lets users receive international payments in USDC, create payment-linked invoices, automate reconciliation with AI, and settle freelance agreements through Soroban smart contracts.

Built for the **Stellar Hacks: Full Orbit** hackathon (DoraHacks, deadline December 29, 2026).

---

## Live demo

| Service | URL |
|---------|-----|
| Web app | [https://orbit-pay-eight.vercel.app](https://orbit-pay-eight.vercel.app) |
| API health | `https://orbit-pay-eight.vercel.app/api/v1/health` |

> The live demo runs on Stellar **Testnet** — no real funds are used.  
> You need the [Freighter wallet extension](https://www.freighter.app/) installed and switched to **Testnet** mode to connect.

---

## Architecture

```mermaid
graph TD
    Browser["Browser\n(Next.js 15)"]
    Mobile["Mobile\n(Expo / React Native)"]
    API["NestJS API\n:3001"]
    DB["PostgreSQL\n(Prisma ORM)"]
    Horizon["Stellar Horizon\n(Testnet REST API)"]
    Soroban["Soroban RPC\n(Smart contracts)"]
    Freighter["Freighter Wallet\n(Browser extension)"]

    Browser -->|"HTTPS /api/v1/*\n(proxied)"| API
    Mobile -->|"HTTPS /api/v1/*"| API
    API -->|"Read/write\napplication state"| DB
    API -->|"Verify tx,\nfetch balances"| Horizon
    API -->|"Build XDRs,\nread contract state"| Soroban
    Browser -->|"Sign transactions\n& challenges"| Freighter
    Freighter -->|"Submit signed tx\nto Horizon"| Horizon
```

**Key principle:** The server never holds private keys. It builds unsigned transaction XDRs and returns them to the browser. The user signs them in Freighter, submits directly to Horizon, and reports the resulting tx hash back to the API for verification.

---

## What it does

**Core payment journey** (live on Stellar Testnet):

1. **Connect wallet** — Freighter challenge-response authentication, no password stored
2. **Create invoice** — auto-numbered, with shareable payment link and QR code
3. **Client pays** — unsigned XDR built server-side, signed in Freighter, submitted to Horizon
4. **Backend verifies** — amount, USDC issuer, and recipient checked on-chain before confirming
5. **Invoice marked paid** automatically

> **What is on-chain vs off-chain:**  
> USDC payment transactions are real Stellar Testnet transactions — verifiable on [Stellar Expert](https://stellar.expert/explorer/testnet).  
> Invoice records, user profiles, and payment history are stored in PostgreSQL (off-chain).  
> The Soroban escrow contract is deployed on Testnet and executes fund locking and release on-chain. Milestone *metadata* (descriptions, status labels) is mirrored in PostgreSQL for display purposes.

**Smart escrow** (Soroban contract, on-chain):

- Payer funds the contract with the agreed total — tokens locked on-chain
- Payer approves each milestone — approval recorded on-chain
- Payee claims released funds — the contract transfers tokens directly
- No third-party control; refund only possible before any approval

**AI features** (off-chain, backed by DB queries):

- Invoice text extraction — paste any invoice, review extracted fields, save manually
- Payment reconciliation — matches a tx hash to pending invoices by amount, asset, recipient
- Financial assistant — answers questions about payment activity; cannot sign or submit transactions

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
| Deployment | Vercel (web), self-hosted or Railway (API) |

---

## Repository structure

```
orbitpay/
├── apps/
│   ├── web/          Next.js 15 web application
│   ├── api/          NestJS REST API
│   └── mobile/       Expo React Native app
├── packages/
│   └── shared/       Shared types, Stellar constants, money utilities
├── contracts/
│   └── escrow/       Soroban escrow contract (Rust)
├── docs/
│   ├── architecture.md
│   ├── api.md
│   ├── setup.md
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
- [Freighter wallet](https://www.freighter.app/) browser extension set to **Testnet** mode

### 1. Clone and install

**Linux / macOS:**
```bash
git clone https://github.com/ATony2500/OrbitPay.git
cd OrbitPay
npm install
```

**Windows (PowerShell):**
```powershell
git clone https://github.com/ATony2500/OrbitPay.git
cd OrbitPay
npm install
```

> **Peer dependency conflicts:** The `.npmrc` at the root already sets `legacy-peer-deps=true` to handle conflicts from the crypto/blockchain packages. If `npm install` still fails, run `npm install --legacy-peer-deps`.

### 2. Configure environment

**Linux / macOS:**
```bash
cp .env.example .env
```

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

Then edit `.env` with your values. Minimum required:

```env
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/orbitpay_dev"
JWT_SECRET="a-long-random-secret-min-32-chars"
STELLAR_NETWORK="testnet"
PORT=3001
NODE_ENV="development"
WEB_URL="https://localhost:3000"
```

### 3. Set up the database

```bash
npx prisma db push --schema apps/api/prisma/schema.prisma
```

### 4. Run all apps

```bash
npm run dev
```

This starts the web app, API, mobile, and shared package watcher via Turborepo.

| Service | URL |
|---------|-----|
| Web app | https://localhost:3000 |
| API | http://localhost:3001/api/v1 |
| Expo mobile | QR code in terminal |

### 5. HTTPS and Freighter

The `npm run dev` command starts the web app on plain **HTTP** (`next dev --port 3000`).

The Freighter/Varial wallet extension **requires HTTPS** to sign messages. If you get a "website connection is not secure" error when connecting your wallet, start the web app with HTTPS instead:

**Linux / macOS:**
```bash
cd apps/web
npx next dev --experimental-https --port 3000
```

**Windows (PowerShell):**
```powershell
cd apps\web
npx next dev --experimental-https --port 3000
```

On first run this downloads `mkcert` and generates a local certificate. Your browser will warn about the self-signed certificate — click **Advanced → Proceed to localhost** to accept it. The API and other services continue to run separately on their normal ports.

---

## Windows development notes

- **PowerShell 5.x** does not support `&&` to chain commands. Use `;` or run commands separately.
- **Port conflicts:** Kill lingering Node processes with `Stop-Process -Name node -Force`
- **Slow installs:** The dependency tree is large (~1,900 packages). First install takes 5–15 minutes.
- **Line endings:** Git may warn about CRLF — this is harmless on Windows.

---

## Escrow contract

The Soroban contract lives in `contracts/escrow/` and is deployed on Stellar Testnet. It enforces milestone-based payment release entirely on-chain — the API cannot override or bypass it.

```bash
cd contracts/escrow
make test      # Run unit tests
make deploy SOURCE=mykey   # Deploy to testnet (requires Stellar CLI + Rust)
```

See [`docs/contract-deploy.md`](docs/contract-deploy.md) for full deployment instructions.

**Contract functions:**

| Function | Caller | On-chain effect |
|----------|--------|-----------------|
| `initialize` | Payer | Store payer, payee, token addresses |
| `add_milestone` | Payer | Record deliverable and amount |
| `fund_escrow` | Payer | Transfer tokens into contract |
| `approve_milestone` | Payer | Mark milestone complete |
| `release_funds` | Payee | Transfer approved tokens to payee |
| `refund` | Payer | Return all tokens (pre-approval only) |
| `get_escrow` | Anyone | Read current contract state |

---

## Security highlights

- **Wallet auth:** Ed25519 challenge-response — Freighter signs `SHA-256("Stellar Signed Message:\n" + challenge)`; server verifies against the public key. No passwords stored.
- **Transaction signing:** Always in Freighter, never on the server
- **USDC verification:** Checked by both asset code AND issuer address on-chain
- **Monetary precision:** `Decimal(18,7)` throughout — no floating-point arithmetic
- **Idempotency:** Every payment has an idempotency key — no double-processing
- **AI constraints:** The AI assistant cannot sign transactions or access wallet keys

Full details in [`docs/security.md`](docs/security.md).

---

## Stellar Testnet verifications

| Item | Value |
|------|-------|
| Network | Stellar Testnet |
| Horizon URL | https://horizon-testnet.stellar.org |
| Soroban RPC | https://soroban-testnet.stellar.org |
| Demo payment tx hash | *(included in DoraHacks submission)* |
| Escrow contract ID | *(included in DoraHacks submission)* |

---

## Documentation

| Document | Description |
|----------|-------------|
| [`docs/architecture.md`](docs/architecture.md) | System design and layer breakdown |
| [`docs/api.md`](docs/api.md) | Full REST API reference |
| [`docs/setup.md`](docs/setup.md) | Detailed local development setup |
| [`docs/security.md`](docs/security.md) | Security model and threat considerations |
| [`docs/contract-deploy.md`](docs/contract-deploy.md) | Soroban contract deployment guide |
| [`docs/demo-script.md`](docs/demo-script.md) | 5-minute hackathon demo walkthrough |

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
| 6 | Testing, docs, deployment | ✅ |

---

## Contributing

Pull requests are welcome. For significant changes, open an issue first.

**Linux / macOS:**
```bash
git checkout -b feature/your-feature
# make changes
npm run lint
git commit -m "feat: your feature"
git push origin feature/your-feature
```

**Windows (PowerShell):**
```powershell
git checkout -b feature/your-feature
# make changes
npm run lint
git commit -m "feat: your feature"
git push origin feature/your-feature
```

---

## License

MIT
