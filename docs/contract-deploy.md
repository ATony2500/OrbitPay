# Deploying the OrbitPay Escrow Contract

## Prerequisites

```bash
# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Add wasm32 target
rustup target add wasm32-unknown-unknown

# Install Stellar CLI
cargo install --locked stellar-cli --features opt

# Verify
stellar --version
```

## Setup

```bash
# Create or import a testnet identity
stellar keys generate --global mykey --network testnet

# Fund it via Friendbot
stellar keys fund mykey --network testnet

# Confirm balance
stellar account balance mykey --network testnet
```

## Build and deploy

```bash
cd contracts/escrow

# Run tests first
make test

# Build + optimize
make optimize

# Deploy to testnet (prints CONTRACT_ID)
make deploy SOURCE=mykey
```

Copy the printed contract ID into your `.env`:

```
ESCROW_CONTRACT_ID=CXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

Then restart the API server.

## Verify deployment

```bash
# Read escrow state (after initializing via the app)
ESCROW_CONTRACT_ID=<your-id> make read SOURCE=mykey
```

Or use Stellar Expert testnet explorer:
https://stellar.expert/explorer/testnet/contract/<your-contract-id>

## Demo flow (without deployed contract)

If `ESCROW_CONTRACT_ID` is not set, the escrow service operates in **off-chain demo mode**:
- Escrow records are created and milestones tracked in PostgreSQL.
- Approve and release actions update the database without on-chain transactions.
- This is sufficient for demonstrating the product flow to judges.
- For full judging credit, deploy the contract and set `ESCROW_CONTRACT_ID`.

## Contract functions

| Function            | Caller  | Description                                 |
|---------------------|---------|---------------------------------------------|
| `initialize`        | Payer   | Set up payer, payee, token address          |
| `add_milestone`     | Payer   | Add deliverable with amount (before funding)|
| `fund_escrow`       | Payer   | Lock full agreed amount in contract         |
| `approve_milestone` | Payer   | Confirm milestone is complete               |
| `release_funds`     | Payee   | Claim approved milestone to wallet          |
| `refund`            | Payer   | Return funds (before any approvals)         |
| `get_escrow`        | Anyone  | Read current state                          |

## Security properties

- `require_auth` enforced on every state-changing function.
- Funds cannot be withdrawn except through `release_funds` (payee) or `refund` (payer).
- Each milestone can be released exactly once.
- Refund is impossible after any milestone is approved.
- Contract ID is recorded in the database for audit trail.
