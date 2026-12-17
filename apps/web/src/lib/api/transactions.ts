import { api } from './client';

export interface TransactionRecord {
  id: string;
  txHash: string;
  ledger: number;
  network: string;
  successful: boolean;
  confirmedAt: string;
  amount: string;
  assetCode: string;
  senderPublicKey: string;
  recipientPublicKey: string;
  explorerUrl: string;
}

export interface TransactionPage {
  items: TransactionRecord[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export async function getTransactions(
  token: string,
  page = 1,
  pageSize = 20,
): Promise<TransactionPage> {
  return api.get<TransactionPage>(
    `/transactions?page=${page}&pageSize=${pageSize}`,
    token,
  );
}

export async function getTransaction(token: string, hash: string) {
  return api.get(`/transactions/${hash}`, token);
}
