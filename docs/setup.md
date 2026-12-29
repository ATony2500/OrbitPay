# Setup Guide

## First-time install

The monorepo uses npm workspaces. Run this from the repo root:

```bash
npm install
```

If you hit a peer dependency error, use:

```bash
npm install --legacy-peer-deps
```

## Common issues

### `react-query` peer dep conflict
The web app uses `@tanstack/react-query` v5 (React 19 compatible). Make sure you don't have the legacy `react-query` v3 package — it was removed but may appear in older lockfiles.

### Freighter not detected
Install the [Freighter browser extension](https://www.freighter.app/), reload the page, and try connecting again.

### Database connection refused
Make sure PostgreSQL is running and `DATABASE_URL` in `.env` is correct. Then run:

```bash
cd apps/api
npx prisma migrate dev
```

## Running individual apps

```bash
# Web only
cd apps/web && npm run dev

# API only  
cd apps/api && npm run dev

# Mobile
cd apps/mobile && npm run dev
```

## Stellar Testnet accounts

Get a funded testnet account at [friendbot](https://friendbot.stellar.org/?addr=YOUR_PUBLIC_KEY) or through the Freighter wallet (it has a built-in testnet funder).
