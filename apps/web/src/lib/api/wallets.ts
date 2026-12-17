import { api } from './client';
import type { WalletBalance } from '@orbitpay/shared';

export interface BalanceResponse {
  publicKey: string;
  network: string;
  balances: WalletBalance[];
}

export async function getBalances(token: string): Promise<BalanceResponse> {
  return api.get<BalanceResponse>('/wallets/balance', token);
}

export async function getAccountInfo(token: string) {
  return api.get('/wallets/account', token);
}

export interface HorizonPayment {
  id: string;
  txHash: string;
  type: string;
  createdAt: string;
  from: string;
  to: string;
  assetCode: string;
  assetIssuer: string | null;
  amount: string;
  isNative: boolean;
}

export async function getRecentPayments(
  token: string,
  limit = 20,
): Promise<HorizonPayment[]> {
  return api.get<HorizonPayment[]>(`/wallets/payments?limit=${limit}`, token);
}
