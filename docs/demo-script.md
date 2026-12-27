# OrbitPay — Judge Demo Script

**Duration:** 3–5 minutes  
**Network:** Stellar Testnet  
**Prerequisite:** Freighter wallet installed, funded with testnet XLM and USDC via Friendbot

---

## Setup (before the demo)

1. Start the API: `cd apps/api && npx nest start --watch`
2. Start the web app with HTTPS (required for Freighter): `cd apps/web && npx next dev --experimental-https --port 3000`
3. Open `https://localhost:3000` in a browser with Freighter installed and set to **Testnet**
4. Have a second browser tab ready with `https://stellar.expert/explorer/testnet`

> **On-chain vs off-chain at a glance:**  
> ✅ **On-chain (Stellar Testnet, verifiable):** USDC payment transactions, escrow contract fund/approve/release calls  
> 📋 **Off-chain (PostgreSQL):** Invoice records, user profiles, payment history display, milestone descriptions

---

## Scene 1 — Connect wallet (30 seconds)

**Narration:** "OrbitPay authenticates by wallet signature — no password, no email."

Steps:
1. Click **Connect Wallet** on the landing page
2. Click **Freighter Wallet** — the app requests a one-time challenge
3. Approve the signature request in Freighter
4. The dashboard loads — show the balance cards pulling live data from Horizon

**What judges see:**
- Challenge-response authentication (not password auth)
- Real Stellar account balances
- Testnet badge confirming the network

---

## Scene 2 — Create and share an invoice (60 seconds)

**Narration:** "A freelancer creates an invoice and shares a payment link with their client."

Steps:
1. Navigate to **Invoices** → **New Invoice**
2. Fill in:
   - Client Name: `Acme Corp`
   - Currency: `USDC`
   - Amount: `50.00`
   - Due Date: (next week)
   - Description: `Website redesign — Phase 1`
3. Click **Create Invoice**
4. On the invoice detail page, show:
   - Auto-generated invoice number (`INV-2026-0001`)
   - QR code generated from the payment link
   - Copy the payment link

**What judges see:**
- Professional invoice generation
- Shareable payment link with QR code
- USDC denomination

---

## Scene 3 — Send a USDC payment (90 seconds)

**Narration:** "The client pays the invoice by signing a Stellar transaction directly in their wallet."

Steps:
1. Click **Pay This Invoice** on the invoice detail page
2. The payment page shows the invoice amount pre-filled
3. Click **Pay 50.00 USDC**
4. The app shows: *Building transaction…* → *Approve in Freighter…*
5. Approve in Freighter
6. Show: *Broadcasting to Stellar…* → *Verifying on-chain…* → **Payment Confirmed ✓**
7. Click **View on Explorer** — the Stellar Expert page opens showing the confirmed transaction

**What judges see:**
- ✅ **On-chain:** Transaction XDR built server-side, signed client-side (key never leaves Freighter), submitted to Stellar Horizon — verifiable by tx hash
- ✅ **On-chain:** USDC issuer verified on-chain — not just asset code (prevents fake-USDC attacks)
- ✅ **On-chain:** Backend fetches the confirmed tx from Horizon and verifies amount, asset, and recipient before marking confirmed
- 📋 **Off-chain:** Invoice status updated to PAID in PostgreSQL after on-chain verification passes

---

## Scene 4 — Escrow agreement (60 seconds)

**Narration:** "For project work, funds are held in a Soroban smart contract and released milestone by milestone."

Steps:
1. Navigate to **Escrow** → **New Escrow**
2. Fill in:
   - Payee address: (a second testnet account)
   - Description: `Mobile app development`
   - Milestone 1: `Design wireframes — 20.00 USDC`
   - Milestone 2: `Build prototype — 30.00 USDC`
3. Click **Create Escrow Agreement**
4. On the escrow detail page, show:
   - Both milestones in PENDING state
   - Total: 50.00 USDC
   - Contract ID (if deployed) with Stellar Expert link
5. Click **Approve** on Milestone 1
6. Show milestone status change to APPROVED
7. (As payee) click **Claim Funds** on Milestone 1

**What judges see:**
- ✅ **On-chain:** Soroban contract call to `fund_escrow` locks tokens in the contract — verifiable on Stellar Expert
- ✅ **On-chain:** `approve_milestone` and `release_funds` are real contract invocations — each produces a verifiable tx hash
- 📋 **Off-chain:** Milestone descriptions, status labels, and escrow metadata are stored in PostgreSQL and mirrored from on-chain state for display
- The contract enforces all rules — the API cannot approve or release funds without a valid signed transaction

---

## Scene 5 — AI assistant (30 seconds)

**Narration:** "OrbitPay's AI assistant reconciles payments and answers financial questions."

Steps:
1. Navigate to **AI Assistant**
2. In the **Chat** tab, type: *"How much have I received in total?"*
3. Show the response drawing from real payment data
4. Switch to **Extract Invoice** tab
5. Paste sample invoice text, click **Extract Fields**
6. Show the extracted fields — confidence score, editable before saving

**What judges see:**
- AI backed by real database queries, not invented data
- Invoice extraction with user confirmation step (AI never saves directly)
- Clear note that AI cannot sign transactions

---

## Verification points for judges

After the demo, provide these for independent verification:

| Item | Value |
|------|-------|
| GitHub repository | https://github.com/ATony2500/OrbitPay |
| Stellar network | Testnet |
| Demo payment tx hash | *(fill in after demo)* |
| Stellar Expert link | `https://stellar.expert/explorer/testnet/tx/<hash>` |
| Escrow contract ID | *(fill in after `make deploy`)* |
| Contract on explorer | `https://stellar.expert/explorer/testnet/contract/<id>` |

---

## What to emphasise to judges

**Working product (30 pts):**
- End-to-end payment journey: invoice → payment link → Stellar transaction → on-chain verification → invoice marked PAID
- Every transaction hash is verifiable on Stellar Expert testnet

**Innovation (25 pts):**
- AI reconciliation + Soroban escrow combination is novel in the African fintech context
- Challenge-response wallet auth (no passwords)
- Backend verifies USDC issuer address — prevents fake-USDC attacks

**Market fit (25 pts):**
- Specific problem: African freelancers need reliable cross-border payment receipt
- USDC on Stellar settles in 3–5 seconds at <$0.001 per transaction
- Payment links and QR codes work for clients without OrbitPay accounts

**Code quality (20 pts):**
- Monorepo with shared types — no duplicated data models
- All monetary values are `Decimal(18,7)` — no float arithmetic
- Soroban contract has 8 unit tests covering full lifecycle
- Security model documented; AI safety constraints enforced at API level
