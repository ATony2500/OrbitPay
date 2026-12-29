# OrbitPay API Reference

Base URL: `http://localhost:3001/api/v1`

All protected endpoints require `Authorization: Bearer <jwt_token>`.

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

### `POST /auth/challenge`
Issue a one-time signing challenge for a Stellar public key.

**Body**
```json
{ "publicKey": "GXXXXXXX..." }
```
**Response**
```json
{ "challenge": "orbitpay:auth:a1b2c3...", "expiresAt": "2026-12-27T10:05:00.000Z" }
```

---

### `POST /auth/verify`
Verify a signed challenge and receive a JWT session.

**Body**
```json
{
  "publicKey": "GXXXXXXX...",
  "signedChallenge": "<base64-encoded-signature>",
  "network": "testnet"
}
```
**Response**
```json
{
  "token": "<jwt>",
  "user": { "id": "...", "name": "...", "email": null },
  "wallet": { "publicKey": "GXXXXXXX...", "network": "testnet" },
  "expiresAt": "2026-01-03T10:00:00.000Z"
}
```

---

## Users  *(protected)*

### `GET /users/me`
Current user profile.

### `PATCH /users/me`
Update profile name or email.

**Body** `{ "name": "Alice", "email": "alice@example.com" }`

---

## Wallets  *(protected)*

### `GET /wallets/balance`
Live Stellar account balances from Horizon.

**Response**
```json
{
  "publicKey": "GXXXXXXX...",
  "network": "testnet",
  "balances": [
    { "assetCode": "USDC", "assetIssuer": "GBBD47...", "balance": "500.0000000", "isNative": false },
    { "assetCode": "XLM",  "assetIssuer": null,       "balance": "9.9999300",   "isNative": true  }
  ]
}
```

### `GET /wallets/account`
Stellar account info (sequence number, thresholds, flags).

### `GET /wallets/payments?limit=20`
Recent Horizon payment operations for the authenticated wallet.

### `GET /wallets/list`
Wallets stored in the database for this user.

---

## Invoices  *(protected)*

### `POST /invoices`
Create a new invoice.

**Body**
```json
{
  "clientName": "Acme Corp",
  "clientEmail": "pay@acme.com",
  "currency": "USDC",
  "amount": "500.00",
  "dueDate": "2027-01-15T00:00:00.000Z",
  "description": "Website redesign",
  "items": [
    { "description": "Design", "quantity": 1, "unitPrice": "300.00" },
    { "description": "Development", "quantity": 1, "unitPrice": "200.00" }
  ]
}
```
**Response** — full `Invoice` object including auto-generated `invoiceNumber` and `paymentLink`.

### `GET /invoices?page=1&pageSize=20&status=PENDING`
Paginated invoice list. `status` filter: `PENDING | PAID | OVERDUE | CANCELLED | DRAFT`.

### `GET /invoices/:id`
Invoice detail including line items and linked payments.

### `PATCH /invoices/:id`
Update invoice fields (not allowed on PAID invoices).

### `DELETE /invoices/:id`
Cancel an invoice (not allowed on PAID invoices).

---

## Public payment link  *(no auth required)*

### `GET /pay/:token`
Returns public invoice details for a shareable payment link.
Used by the payment page to display invoice info to the payer.

---

## Payments  *(protected)*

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

### `POST /payments/verify`
Verify a submitted transaction on Horizon and mark payment confirmed.
Checks asset code, USDC issuer, recipient, and amount.

**Body** `{ "paymentId": "clxxx...", "txHash": "a1b2c3..." }`

**Response** `{ "verified": true, "explorerUrl": "https://stellar.expert/..." }`

### `GET /payments?page=1&pageSize=20`
Payment history for the authenticated wallet.

---

## Transactions  *(protected)*

### `GET /transactions?page=1&pageSize=20`
Paginated verified transaction history.

### `GET /transactions/:hash`
Single transaction with on-chain verification from Horizon.

---

## Escrow  *(protected)*

### `POST /escrows`
Create an escrow agreement and return XDRs for each setup step.

**Body**
```json
{
  "payeePublicKey": "GXXXXXXX...",
  "assetCode": "USDC",
  "description": "Website project",
  "milestones": [
    { "description": "Design phase", "amount": "300.00" },
    { "description": "Development phase", "amount": "200.00" }
  ]
}
```

### `GET /escrows`
All escrows where the authenticated wallet is payer or payee.

### `GET /escrows/:id`
Escrow detail including milestones and on-chain state.

### `POST /escrows/:id/fund`
Get `fund_escrow` XDR for payer to sign.

### `POST /escrows/:id/confirm-funded`
Mark escrow funded after tx confirmed. **Body** `{ "txHash": "..." }`

### `POST /escrows/:id/approve`
Get `approve_milestone` XDR (payer only). **Body** `{ "milestoneId": "..." }`

### `POST /escrows/:id/confirm-approved`
Persist milestone approval. **Body** `{ "milestoneId": "...", "txHash": "..." }`

### `POST /escrows/:id/release`
Get `release_funds` XDR (payee only). **Body** `{ "milestoneId": "..." }`

### `POST /escrows/:id/confirm-released`
Persist fund release. **Body** `{ "milestoneId": "...", "txHash": "..." }`

### `POST /escrows/:id/refund`
Get `refund` XDR (payer only, before any approvals).

### `POST /escrows/:id/confirm-refunded`
Persist refund. **Body** `{ "txHash": "..." }`

---

## AI  *(protected)*

### `POST /ai/extract-invoice`
Extract structured invoice fields from free-form text.
AI output is returned to the user for review — never saved automatically.

**Body** `{ "text": "Invoice #2026-001\nAmount: 500 USDC\n..." }`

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
Match a verified transaction to pending invoices by amount, asset, and recipient.

**Body** `{ "txHash": "a1b2c3...", "senderPublicKey": "GXXXXXXX..." }`

**Response** — array of `ReconcileResult` sorted by confidence descending.

### `POST /ai/chat`
Financial assistant. Answers questions about payment history using controlled DB queries.
Cannot sign transactions or access wallet keys.

**Body**
```json
{
  "messages": [
    { "role": "user", "content": "How much have I received this month?" }
  ]
}
```
**Response** `{ "response": "You have received 1,250.00 USDC in confirmed transactions." }`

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

Common status codes:
- `400` — validation error or business logic violation
- `401` — missing or invalid JWT
- `403` — authenticated but not authorised (e.g. not your invoice)
- `404` — resource not found
- `429` — rate limit exceeded (100 req/min)
