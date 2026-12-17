/**
 * Stellar network configuration constants.
 * Always verify assets by BOTH code AND issuer.
 * Never trust an asset solely because its code matches.
 */

export const STELLAR_NETWORKS = {
  testnet: {
    networkPassphrase: 'Test SDF Network ; September 2015',
    horizonUrl: 'https://horizon-testnet.stellar.org',
    sorobanRpcUrl: 'https://soroban-testnet.stellar.org',
    explorerUrl: 'https://stellar.expert/explorer/testnet',
  },
  mainnet: {
    networkPassphrase: 'Public Global Stellar Network ; September 2015',
    horizonUrl: 'https://horizon.stellar.org',
    sorobanRpcUrl: 'https://soroban.stellar.org',
    explorerUrl: 'https://stellar.expert/explorer/public',
  },
} as const;

/**
 * USDC issuers.
 * Circle's official issuer addresses. Never accept USDC from an unknown issuer.
 */
export const USDC_ISSUERS = {
  testnet: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',
  mainnet: 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN',
} as const;

export const NATIVE_ASSET_CODE = 'XLM';

/** Minimum XLM balance required to keep a Stellar account open. */
export const MINIMUM_ACCOUNT_BALANCE = '1';

/** Base fee in stroops (1 stroop = 0.0000001 XLM). */
export const BASE_FEE_STROOPS = 100;
