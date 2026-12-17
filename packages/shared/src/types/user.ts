export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Wallet {
  id: string;
  userId: string;
  publicKey: string;
  network: StellarNetwork;
  createdAt: string;
}

export type StellarNetwork = 'testnet' | 'mainnet';

export interface WalletBalance {
  asset: string;
  assetCode: string;
  assetIssuer: string | null;
  balance: string;
  isNative: boolean;
}
