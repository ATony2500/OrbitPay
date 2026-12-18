# OrbitPay Security Model

## Principle: users keep their keys

OrbitPay never requests, stores, or transmits wallet secret keys or seed phrases. All transaction signing happens inside the user's Freighter browser extension. The application receives only public keys and signed artifacts.

## Authentication

### Wallet challenge-response

1. The frontend calls `POST /auth/challenge` with the user's public key.
2. The backend issues a one-time 32-byte random challenge string, stored server-side with a 5-minute expiry.
3. Freighter signs the challenge bytes using the wallet's Ed25519 private key.
4. The frontend submits the signed challenge to `POST /auth/verify`.
5. The backend verifies the Ed25519 signature against the public key using `Keypair.verify` from `@stellar/stellar-sdk`. An invalid signature or expired challenge is rejected with 401.
6. On success, a JWT (7-day expiry, HS256, server-side secret) is issued and stored client-side.

No password, no email verification, no OAuth. The cryptographic proof of wallet ownership is the authentication.

### JWT protection

All application endpoints (except `GET /health` and `GET /pay/:token`) require a valid Bearer token. The `JwtAuthGuard` (Passport JWT strategy) validates the signature and expiry on every request.

## Payment security

### Transaction signing

The payment flow is:

1. Backend builds an unsigned Stellar transaction XDR (`TransactionBuilder`).
2. The XDR is sent to the frontend — the backend never signs transactions on behalf of users.
3. The user reviews and approves the transaction in Freighter.
4. Freighter signs with the user's private key; the signed XDR is submitted to Stellar Horizon.
5. The backend verifies the submitted transaction on Horizon, confirming amount, asset code, asset issuer, and recipient before marking the payment confirmed.

### USDC asset verification

USDC is verified by **both asset code and issuer address**, not by code alone. The application uses the official Circle USDC issuer addresses:

- Testnet: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
- Mainnet: `GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN`

Any payment using an asset that claims to be USDC but has a different issuer is rejected at the API layer before an XDR is built.

### Idempotency

Every payment record has a unique idempotency key (UUIDv4). Calling `POST /payments/verify` twice with the same payment ID returns the existing result without creating a duplicate record. This prevents double-processing from network retries.

### Amount precision

All monetary amounts are stored as `Decimal(18,7)` in PostgreSQL (never `Float`). Amounts are transmitted as decimal strings between the API and frontend. Floating-point arithmetic is never used for financial calculations.

## Soroban smart contract security

The escrow contract enforces:

- **`require_auth`** on every state-changing function — Soroban verifies the caller's signature on-chain.
- Only the **payer** may initialize, add milestones, fund, approve milestones, and request refunds.
- Only the **payee** may request fund release after approval.
- Only the **contract itself** executes token transfers — no direct withdrawal path exists.
- Each milestone may be released **exactly once**.
- Refunds are impossible after any milestone has been approved, preventing payer from reclaiming funds mid-project.
- The contract panics (reverts) on all invalid state transitions.

## API security

### Rate limiting

Global rate limit: 100 requests per 60 seconds per IP via `ThrottlerModule`. AI endpoints are covered by this limit.

### Input validation

All request bodies are validated with `class-validator` decorators. The global `ValidationPipe` has `whitelist: true` and `forbidNonWhitelisted: true` — unknown fields are stripped and forbidden fields cause a 400 error.

### CORS

The API accepts requests only from the web app origin (`WEB_URL` env var) and the Expo dev server (`localhost:8081`).

### Sensitive data

- Private keys and seed phrases: never stored, never logged, never transmitted to the server.
- JWT secret: stored in `JWT_SECRET` environment variable, never hardcoded.
- API keys (AI, etc.): stored in environment variables, never in source code or logs.
- Transaction hashes: stored with a unique constraint — cannot be duplicated.

## AI safety

The AI assistant:
- Receives only aggregated, anonymised financial summaries from the database.
- Never has access to wallet keys, raw private data, or the ability to sign transactions.
- Cannot initiate payments, approve milestones, or modify any records.
- LLM responses for financial decisions are presented to the user for confirmation, never applied automatically.
- Invoice extraction output is editable before saving — AI suggestions are not persisted directly.

## Audit trail

All significant actions (payments, invoice state changes, escrow transitions) are recorded in the `audit_logs` table with user ID, action type, resource ID, and timestamp. These records are append-only.

## Testnet notice

OrbitPay is deployed on Stellar Testnet. No real funds are used. The application should not be deployed to Stellar Mainnet without:
- A security audit of the Soroban escrow contract.
- A compliance review for the target markets (Nigeria and other African jurisdictions).
- Integration with a compliant fiat on/off-ramp partner.
