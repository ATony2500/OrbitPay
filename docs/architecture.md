# OrbitPay Architecture

## System overview

OrbitPay is a Stellar-powered payment platform for African freelancers and businesses. It is built as a monorepo containing a Next.js web app, an Expo mobile app, a NestJS backend API, and a Soroban escrow smart contract.

## Repository structure

```
orbitpay/
├── apps/
│   ├── web/          Next.js 15 + TypeScript + Tailwind
│   ├── api/          NestJS + Prisma + PostgreSQL
│   └── mobile/       Expo + React Native
├── packages/
│   └── shared/       Shared types, constants, utilities
├── contracts/
│   └── escrow/       Soroban escrow contract (Rust)
├── database/
│   └── schema.prisma Database schema (source of truth)
└── docs/
```

## Technology stack

| Layer           | Technology                     |
|-----------------|--------------------------------|
| Web frontend    | Next.js 15, TypeScript, Tailwind CSS |
| Mobile          | Expo 53, React Native          |
| API             | NestJS, TypeScript             |
| Database        | PostgreSQL via Prisma ORM      |
| Blockchain      | Stellar (Horizon API)          |
| Smart contracts | Soroban, Rust                  |
| Wallet          | Freighter (browser extension)  |
| AI              | LLM API with structured output |
| Monorepo        | Turborepo                      |

## Layers

### 1. User applications
Web (Next.js) and mobile (Expo). Both use the same backend API and authentication system. Never manage private keys or sign transactions — all signing happens in the user's Freighter wallet.

### 2. API gateway (NestJS)
Handles authentication, input validation (class-validator), rate limiting (ThrottlerModule), and routes requests to domain services.

### 3. Application services
- **Auth**: Wallet challenge/response authentication. Issues short-lived challenges; verifies Ed25519 signatures. Never collects secret keys.
- **Users**: Profile management. Created automatically on first wallet connection.
- **Wallets**: Balance retrieval from Stellar Horizon.
- **Invoices**: CRUD, invoice numbers, payment links, QR codes.
- **Payments**: Prepare transaction XDRs, verify on-chain results.
- **Transactions**: Store and retrieve verified transaction records.
- **Escrow**: Interact with the deployed Soroban contract.
- **AI**: Invoice data extraction, payment-to-invoice reconciliation.

### 4. Stellar integration
The `StellarService` wraps `@stellar/stellar-sdk`. It:
- Loads Horizon Server for the configured network.
- Verifies USDC by both asset code AND issuer address.
- Fetches account balances.
- Verifies transaction hashes after wallet submission.

### 5. Database (PostgreSQL)
PostgreSQL is the application's source of truth for user, invoice, and payment records. Stellar is the authoritative source for settled transactions.

**Key rules:**
- Monetary amounts stored as `Decimal(18,7)`, never `Float`.
- Transaction hashes have unique constraints.
- Private keys are never stored.
- Idempotency keys prevent duplicate payment processing.

### 6. Soroban escrow contract
A Rust contract deployed on Stellar Testnet. Manages milestone-based escrow:
- Payer funds the contract with the agreed total.
- Payer approves each milestone.
- Payee requests release of approved milestones.
- Contract transfers tokens — no manual override.

## Security model

- Wallet authentication: challenge-response with Ed25519 signature verification.
- No secret key storage: the application never sees wallet secrets.
- Asset verification: USDC verified by issuer address, not just code.
- Idempotency: payment operations keyed to prevent double-processing.
- Audit trail: all significant actions logged to `audit_logs`.
- Rate limiting: 100 requests/minute globally.
- Input validation: all API inputs validated and stripped before processing.
