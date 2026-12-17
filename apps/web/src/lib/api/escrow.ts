import { api } from './client';

export interface EscrowMilestone {
  id: string;
  description: string;
  amount: string;
  status: 'PENDING' | 'APPROVED' | 'PAID';
  order: number;
  approvedAt?: string;
  releasedAt?: string;
}

export interface Escrow {
  id: string;
  contractId?: string;
  payerPublicKey: string;
  payeePublicKey: string;
  amount: string;
  assetCode: string;
  status: 'CREATED' | 'FUNDED' | 'ACTIVE' | 'COMPLETED' | 'REFUNDED';
  network: string;
  description?: string;
  createdAt: string;
  milestones: EscrowMilestone[];
}

export interface CreateEscrowInput {
  payeePublicKey: string;
  assetCode: 'USDC' | 'XLM' | 'EURC';
  description?: string;
  milestones: Array<{ description: string; amount: string }>;
}

export interface CreateEscrowResult {
  escrow: Escrow;
  escrowId: string;
  contractId: string;
  xdrs: Record<string, string>;
}

export async function createEscrow(
  token: string,
  input: CreateEscrowInput,
): Promise<CreateEscrowResult> {
  return api.post<CreateEscrowResult>('/escrows', input, token);
}

export async function getEscrows(token: string): Promise<Escrow[]> {
  return api.get<Escrow[]>('/escrows', token);
}

export async function getEscrow(token: string, id: string): Promise<Escrow & { onChainState: unknown }> {
  return api.get(`/escrows/${id}`, token);
}

export async function approveEscrowMilestone(
  token: string,
  escrowId: string,
  milestoneId: string,
): Promise<{ xdr?: string; approved?: boolean; offChain?: boolean }> {
  return api.post(`/escrows/${escrowId}/approve`, { milestoneId }, token);
}

export async function releaseEscrowFunds(
  token: string,
  escrowId: string,
  milestoneId: string,
): Promise<{ xdr?: string; released?: boolean; offChain?: boolean }> {
  return api.post(`/escrows/${escrowId}/release`, { milestoneId }, token);
}

export async function confirmApproved(
  token: string,
  escrowId: string,
  milestoneId: string,
  txHash: string,
) {
  return api.post(`/escrows/${escrowId}/confirm-approved`, { milestoneId, txHash }, token);
}

export async function confirmReleased(
  token: string,
  escrowId: string,
  milestoneId: string,
  txHash: string,
) {
  return api.post(`/escrows/${escrowId}/confirm-released`, { milestoneId, txHash }, token);
}

export async function refundEscrow(token: string, escrowId: string) {
  return api.post(`/escrows/${escrowId}/refund`, {}, token);
}
