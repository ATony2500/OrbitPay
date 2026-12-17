import { api } from './client';

export interface PreparePaymentInput {
  recipientPublicKey: string;
  amount: string;
  assetCode: 'USDC' | 'XLM' | 'EURC';
  assetIssuer?: string;
  invoiceId?: string;
  memo?: string;
}

export interface PreparedPayment {
  paymentId: string;
  transactionXdr: string;
  networkPassphrase: string;
  network: 'testnet' | 'mainnet';
  expiresAt: string;
}

export interface VerifyPaymentResult {
  verified: boolean;
  reason?: string;
  alreadyConfirmed?: boolean;
  explorerUrl?: string;
  transaction?: {
    txHash: string;
    ledger: number;
    confirmedAt: string;
  };
}

export async function preparePayment(
  token: string,
  input: PreparePaymentInput,
): Promise<PreparedPayment> {
  return api.post<PreparedPayment>('/payments/prepare', input, token);
}

export async function verifyPayment(
  token: string,
  paymentId: string,
  txHash: string,
): Promise<VerifyPaymentResult> {
  return api.post<VerifyPaymentResult>('/payments/verify', { paymentId, txHash }, token);
}
