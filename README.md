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
| Web app | [https://orbit-pay.vercel.app](https://orbit-pay.vercel.app) |
| API health | `GET /api/v1/health` (proxied through the web app) |

> The live demo runs on Stellar **Testnet** — no real funds are used.  
> You need the [Freighter wallet extension](https://www.freighter.app/) installed and switched to Testnet mode to connect.

---

## What it does

**Core payment journey** (fully working on Stellar Testnet):

1. **Connect wallet** — Freighter challenge-response authentication, no password stored
2. **Create invoice** — auto-numbered, with shareable payment link and QR code
3. **Client pays** — unsigned XDR built server-side, signed in Freighter, submitted to Horizon
4. **Backend verifies** — amount, USDC issuer, and recipient checked on-chain before confirming
5. **Invoice marked paid** automatically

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

```bash
git clone https://github.com/ATony2500/OrbitPay.git
cd OrbitPay
npm install
```

> **Note:** This monorepo has complex peer dependencies. If `npm install` fails with `ERESOLVE`, the `.npmrc` at the root already sets `legacy-peer-deps=true`. If you still hit issues run `npm install --legacy-peer-deps`.

### 2. Configure environment

```bash
cp .env.example .env   # or copy the .env template below
```

Minimum required variables in `.env`:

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

| Service | URL |
|---------|-----|
| Web app | https://localhost:3000 |
| API | http://localhost:3001/api/v1 |
| API health | http://localhost:3001/api/v1/health |

> **HTTPS required for Freighter:** The Freighter/Varial wallet extension only works on HTTPS origins. The dev server uses `--experimental-https` which auto-generates a local certificate via `mkcert`. Your browser will show a certificate warning on first visit — click "Advanced → Proceed" to accept it.

### 5. Verify the API

```bash
npm run healthcheck
```

---

## Windows development notes

The project was developed and tested on Windows with WAMP64 for PostgreSQL. A few things to know:

- **PowerShell:** Use `;` instead of `&&` to chain commands (`npm install; npm run dev`), or run them separately. PowerShell 5.x does not support `&&`.
- **Port conflicts:** If `npm run dev` fails with `EADDRINUSE`, kill lingering Node processes: `Stop-Process -Name node -Force`
- **HTTPS cert:** On first run, `next dev --experimental-https` will prompt for admin access to install the mkcert CA. Accept it.

---

## Escrow contract

The Soroban contract is in `contracts/escrow/`. It enforces milestone-based payment release on-chain.

```bash
cd contracts/escrow
make test     # Run unit tests
make deploy SOURCE=mykey   # Deploy to testnet (requires Stellar CLI + Rust)
```

See [`docs/contract-deploy.md`](docs/contract-deploy.md) for full deployment instructions.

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

```bash
# Create a feature branch
git checkout -b feature/your-feature

# Make changes, then
npm run lint
npm run test

git commit -m "feat: your feature"
git push origin feature/your-feature
```

---

## License

MIT
