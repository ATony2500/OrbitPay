# Setup Guide

## Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| Node.js | ≥ 20 | Check with `node --version` |
| npm | ≥ 10 | Check with `npm --version` |
| PostgreSQL | 15+ | Running locally or remote |
| Freighter wallet | Latest | Browser extension, set to Testnet mode |

---

## First-time install

The monorepo uses npm workspaces with Turborepo. Run everything from the repo root:

```bash
git clone https://github.com/ATony2500/OrbitPay.git
cd OrbitPay
npm install
```

The `.npmrc` at the root sets `legacy-peer-deps=true` to handle peer dependency conflicts from the crypto/blockchain packages. If the install still fails, run:

```bash
npm install --legacy-peer-deps
```

> **Windows users:** Do not use `npm install && npm run dev` in PowerShell 5.x — `&&` is not supported. Run each command separately or use `;` between them.

---

## Environment configuration

Copy the example env file and fill in the required values:

```bash
cp .env.example .env
```

Minimum required values:

```env
# PostgreSQL connection string
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/orbitpay_dev"

# JWT signing secret — generate with: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET="your-64-char-hex-secret"

# Stellar network
STELLAR_NETWORK="testnet"
STELLAR_HORIZON_URL="https://horizon-testnet.stellar.org"
STELLAR_SOROBAN_RPC_URL="https://soroban-testnet.stellar.org"

# Server
PORT=3001
NODE_ENV="development"

# CORS — must match where your Next.js app runs
WEB_URL="https://localhost:3000"

# Next.js API URL (used by web app)
NEXT_PUBLIC_API_URL="http://localhost:3001/api/v1"
```

Optional (AI features degrade gracefully without these):

```env
AI_API_KEY="sk-..."
AI_MODEL="gpt-4o-mini"
ESCROW_CONTRACT_ID="CXXXXXXX..."
```

---

## Database setup

Create the database schema (this also runs `prisma generate`):

```bash
npx prisma db push --schema apps/api/prisma/schema.prisma
```

If you need to reset the database during development:

```bash
npx prisma db push --force-reset --schema apps/api/prisma/schema.prisma
```

To open Prisma Studio (database browser):

```bash
cd apps/api && npx prisma studio
```

---

## Running the full stack

```bash
npm run dev
```

This starts all four workspaces via Turborepo:

| Service | URL | Notes |
|---------|-----|-------|
| Web app | https://localhost:3000 | Next.js with HTTPS |
| API | http://localhost:3001/api/v1 | NestJS |
| Mobile | Expo CLI QR code | Requires Expo Go app |
| Shared | TypeScript watch mode | Library package |

---

## HTTPS requirement for Freighter

The Freighter (Varial) wallet extension **requires HTTPS** to sign messages — it refuses to connect to plain HTTP origins. The dev server handles this automatically:

```bash
# Already included in npm run dev, but you can also run directly:
cd apps/web
npx next dev --experimental-https --port 3000
```

On first run, Next.js downloads `mkcert` and generates a local certificate. Your browser will show a "Your connection is not private" warning — click **Advanced → Proceed to localhost** to accept the self-signed certificate.

The certificate is stored in `apps/web/certificates/` (gitignored).

---

## Running individual apps

```bash
# Web only
cd apps/web
npx next dev --experimental-https --port 3000

# API only
cd apps/api
npx nest start --watch

# Mobile only
cd apps/mobile
npx expo start
```

---

## Stellar Testnet accounts

You need a funded Stellar Testnet account. The easiest ways:

1. **Freighter built-in funder:** Open the Freighter extension → switch to Testnet → it offers to fund your account automatically.
2. **Friendbot:** Visit `https://friendbot.stellar.org/?addr=YOUR_PUBLIC_KEY` in a browser.
3. **Stellar Laboratory:** Go to [laboratory.stellar.org](https://laboratory.stellar.org) → Accounts → Fund with Friendbot.

For USDC on testnet, use the Circle testnet USDC issuer:
`GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`

---

## Common issues

### `ERESOLVE` peer dependency error

The monorepo has conflicting peer deps from crypto/blockchain packages. The `.npmrc` handles this, but if you deleted it:

```bash
echo "legacy-peer-deps=true" > .npmrc
npm install
```

### `nest` is not recognised

The NestJS CLI is a devDependency in `apps/api`. Use `npx nest` instead of `nest` directly:

```bash
cd apps/api && npx nest start --watch
```

### `tsc` is not recognised

TypeScript is a devDependency in each workspace. Use `npx tsc`:

```bash
cd packages/shared && npx tsc --watch
```

### Freighter shows "website connection is not secure"

Your dev server is running on HTTP. Switch to HTTPS:

```bash
cd apps/web && npx next dev --experimental-https --port 3000
```

### Database connection refused

Check that PostgreSQL is running and the `DATABASE_URL` in `.env` is correct. On Windows with WAMP64, the default port is `5432` and the default superuser is `postgres`.

```bash
# Test connection
npx prisma db pull --schema apps/api/prisma/schema.prisma
```

### Port already in use (`EADDRINUSE`)

```bash
# Windows — kill all Node processes
Stop-Process -Name node -Force

# Or find the specific PID
netstat -ano | findstr ":3001"
# Then: Stop-Process -Id <PID> -Force
```

### `Invalid Version` error during npm install

This is a known npm v11 bug when deduplicating monorepo packages with malformed versions. Fix:

```bash
# Delete all node_modules and lockfile, then reinstall
rd /s /q node_modules
del package-lock.json
npm install
```

---

## Verifying everything works

```bash
npm run healthcheck
```

This runs `scripts/healthcheck.ts` which hits every major API endpoint and reports pass/fail.

Expected output:

```
✓ Health check
✓ Auth challenge issued
✓ Stellar Horizon reachable
All checks passed
```
