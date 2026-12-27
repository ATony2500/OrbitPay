# OrbitPay API Reference

**Base URL (local):** `http://localhost:3001/api/v1`  
**Base URL (via web proxy):** `https://localhost:3000/api/v1`

> In production the web app proxies all `/api/v1/*` requests to the backend, so the browser only ever makes same-origin HTTPS calls. The direct API URL is only needed for server-to-server or tooling access.

All protected endpoints require:

```
Authorization: Bearer <jwt_token>
```

JWTs are issued by `POST /auth/verify` and expire after 7 days.

---

## Health

### `GET /health`

Returns API status. No auth required.

```json
{
  "status": "ok",
  "service": "OrbitPay API",
  "version": "0.1.0",
  "timestamp": "2026-12-27T10:00:00.000Z",
  "network": "testnet"
}
```

---

## Authentication

OrbitPay uses a **wallet challenge-response** flow. No passwords are ever stored.

**Signing scheme:** Freighter signs `SHA-256("Stellar Signed Message:\n" + challenge)` with the wallet's Ed25519 private key. The server reconstructs the same hash and verifies the signature against the provided public key.

### `POST /auth/challenge`

Issue a one-time signing challenge for a Stellar public key. Challenges expire after 5 minutes.

**Body**
```json
{ "publicKey": "GXXXXXXX..." }
```

**Response**
```json
{
  "challenge": "orbitpay:auth:a1b2c3...",
  "expiresAt": "2026-12-27T10:05:00.000Z"
}
```

---

### `POST /auth/verify`

Verify a signed challenge and receive a JWT session.

**Body**
```json
{
  "publicKey": "GXXXXXXX...",
  "signedChallenge": "<base64-encoded-ed25519-signature>",
  "network": "testnet"
}
```

**Response**
```json
{
  "token": "<jwt>",
  "user": { "id": "...", "name": null, "email": null },
  "wallet": { "publicKey": "GXXXXXXX...", "network": "testnet" },
  "expiresAt": "2027-01-03T10:00:00.000Z"
}
```

> **Frontend note:** The `signedChallenge` must be base64-encoded. Freighter v4 (`signMessage`) returns the signature already in base64 — pass it directly. Do not hex-encode it.

---

## Users *(protected)*

### `GET /users/me`

Current authenticated user profile.

### `PATCH /users/me`

Update display name or email.

**Body**
```json
{ "name": "Alice Doe", "email": "alice@example.com" }
```

---

## Wallets *(protected)*

### `GET /wallets/balance`

Live Stellar account balances fetched from Horizon.

**Response**
```json
{
  "publicKey": "GXXXXXXX...",
  "network": "testnet",
  "balances": [
    {
      "assetCode": "USDC",
      "assetIssuer": "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
      "balance": "500.0000000",
      "isNative": false
    },
    {
      "assetCode": "XLM",
      "assetIssuer": null,
      "balance": "9.9999300",
      "isNative": true
    }
  ]
}
```

### `GET /wallets/account`

Full Stellar account info (sequence number, thresholds, signers, flags).

### `GET /wallets/payments?limit=20`

Recent payment operations from Horizon for the authenticated wallet.

### `GET /wallets/list`

Wallets stored in the database for this user.

---

## Invoices *(protected)*

### `POST /invoices`

Create a new invoice. `invoiceNumber` and `paymentLink` are auto-generated.

**Body**
```json
{
  "clientName": "Acme Corp",
  "clientEmail": "pay@acme.com",
  "currency": "USDC",
  "amount": "500.00",
  "dueDate": "2027-01-15T00:00:00.000Z",
  "description": "Website redesign — Phase 1",
  "items": [
    { "description": "UI Design", "quantity": 1, "unitPrice": "300.00" },
    { "description": "Frontend build", "quantity": 1, "unitPrice": "200.00" }
  ]
}
```

**Response** — full `Invoice` object including `invoiceNumber`, `paymentLink`, and `paymentToken`.

---

### `GET /invoices?page=1&pageSize=20&status=PENDING`

Paginated invoice list.

`status` values: `PENDING | PAID | OVERDUE | CANCELLED | DRAFT`

---

### `GET /invoices/:id`

Invoice detail including line items and linked payments.

### `PATCH /invoices/:id`

Update invoice fields. Not allowed on `PAID` invoices.

### `DELETE /invoices/:id`

Cancel an invoice. Not allowed on `PAID` invoices.

---

## Public payment link *(no auth required)*

### `GET /pay/:token`

Returns public invoice details for a shareable payment link. Used by the payer's browser to display the invoice before signing.

---

## Payments *(protected)*

### `POST /payments/prepare`

Build an unsigned Stellar transaction XDR ready for Freighter to sign.

**Body**
```json
{
  "recipientPublicKey": "GXXXXXXX...",
  "amount": "500.00",
  "assetCode": "USDC",
  "invoiceId": "clxxx...",
  "memo": "INV-2026-0001"
}
```

**Response**
```json
{
  "paymentId": "clxxx...",
  "transactionXdr": "AAAAAgAAAA...",
  "networkPassphrase": "Test SDF Network ; September 2015",
  "network": "testnet",
  "expiresAt": "2026-12-27T10:05:00.000Z"
}
```

The client signs `transactionXdr` in Freighter and submits it to Horizon, then calls `/payments/verify` with the resulting tx hash.

---

### `POST /payments/verify`

Verify a submitted transaction on Horizon and mark the payment confirmed.

Checks performed server-side:
- Transaction exists on Horizon
- Asset code and USDC issuer match
- Recipient public key matches
- Amount matches (within tolerance)

**Body**
```json
{ "paymentId": "clxxx...", "txHash": "a1b2c3..." }
```

**Response**
```json
{
  "verified": true,
  "explorerUrl": "https://stellar.expert/explorer/testnet/tx/a1b2c3..."
}
```

### `GET /payments?page=1&pageSize=20`

Paginated payment history for the authenticated wallet.

---

## Transactions *(protected)*

### `GET /transactions?page=1&pageSize=20`

Paginated verified transaction history.

### `GET /transactions/:hash`

Single transaction detail with on-chain verification from Horizon.

---

## Escrow *(protected)*

Escrow operations follow a two-step pattern: first call the action endpoint to get a signed XDR, sign it in Freighter, submit to Horizon, then call the `confirm-*` endpoint with the tx hash.

### `POST /escrows`

Create an escrow agreement.

**Body**
```json
{
  "payeePublicKey": "GXXXXXXX...",
  "assetCode": "USDC",
  "description": "Website project — 2 milestones",
  "milestones": [
    { "description": "Design phase", "amount": "300.00" },
    { "description": "Development phase", "amount": "200.00" }
  ]
}
```

### `GET /escrows`

All escrows where the authenticated wallet is payer or payee.

### `GET /escrows/:id`

Escrow detail including milestones and current on-chain state.

### `POST /escrows/:id/fund`

Get `fund_escrow` XDR for the payer to sign.

### `POST /escrows/:id/confirm-funded`

Mark escrow funded after Horizon confirms the transaction.

**Body** `{ "txHash": "..." }`

### `POST /escrows/:id/approve`

Get `approve_milestone` XDR (payer only).

**Body** `{ "milestoneId": "..." }`

### `POST /escrows/:id/confirm-approved`

Persist milestone approval.

**Body** `{ "milestoneId": "...", "txHash": "..." }`

### `POST /escrows/:id/release`

Get `release_funds` XDR (payee only).

**Body** `{ "milestoneId": "..." }`

### `POST /escrows/:id/confirm-released`

Persist fund release.

**Body** `{ "milestoneId": "...", "txHash": "..." }`

### `POST /escrows/:id/refund`

Get `refund` XDR (payer only, before any milestone approvals).

### `POST /escrows/:id/confirm-refunded`

Persist refund completion.

**Body** `{ "txHash": "..." }`

---

## AI *(protected)*

### `POST /ai/extract-invoice`

Extract structured invoice fields from free-form text. Output is returned to the user for review — **never saved automatically**.

**Body**
```json
{ "text": "Invoice #2026-001\nAmount: 500 USDC\nDue: Jan 15 2027\nClient: Acme Corp" }
```

**Response**
```json
{
  "clientName": "Acme Corp",
  "amount": "500.00",
  "currency": "USDC",
  "dueDate": "2027-01-15",
  "confidence": 0.85
}
```

### `POST /ai/reconcile`

Match a verified transaction to pending invoices by amount, asset, and recipient. Returns candidates sorted by confidence.

**Body**
```json
{ "txHash": "a1b2c3...", "senderPublicKey": "GXXXXXXX..." }
```

**Response** — array of `ReconcileResult` objects sorted by `confidence` descending.

### `POST /ai/chat`

Financial assistant. Answers questions about payment history using controlled database queries. Cannot sign transactions or access wallet keys.

**Body**
```json
{
  "messages": [
    { "role": "user", "content": "How much have I received this month?" }
  ]
}
```

**Response**
```json
{
  "response": "You have received 1,250.00 USDC in confirmed transactions this month."
}
```

---

## Error responses

All errors follow this shape:

```json
{
  "statusCode": 400,
  "message": "Description of what went wrong",
  "error": "Bad Request"
}
```

| Status | Meaning |
|--------|---------|
| `400` | Validation error or business logic violation |
| `401` | Missing or invalid JWT |
| `403` | Authenticated but not authorised (e.g. not your invoice) |
| `404` | Resource not found |
| `429` | Rate limit exceeded (100 req/min globally) |
| `500` | Unexpected server error |

---

## Rate limiting

The API enforces **100 requests per minute** globally per IP. Exceeding this returns a `429` with a `Retry-After` header.
