export type PaymentStatus = 'pending' | 'submitted' | 'confirmed' | 'failed';
export type EscrowStatus = 'created' | 'funded' | 'active' | 'completed' | 'refunded' | 'disputed';
export type MilestoneStatus = 'pending' | 'submitted' | 'approved' | 'paid';

export interface Payment {
  id: string;
  invoiceId?: string;
  senderPublicKey: string;
  recipientPublicKey: string;
  amount: string;
  assetCode: string;
  assetIssuer: string | null;
  status: PaymentStatus;
  txHash?: string;
  ledger?: number;
  network: string;
  createdAt: string;
  updatedAt: string;
}

export interface StellarTransaction {
  id: string;
  paymentId: string;
  txHash: string;
  ledger: number;
  network: string;
  envelopeXdr?: string;
  resultXdr?: string;
  confirmedAt: string;
}

export interface Escrow {
  id: string;
  contractId: string;
  payerPublicKey: string;
  payeePublicKey: string;
  amount: string;
  assetCode: string;
  status: EscrowStatus;
  milestones: Milestone[];
  createdAt: string;
}

export interface Milestone {
  id: string;
  escrowId: string;
  description: string;
  amount: string;
  status: MilestoneStatus;
  order: number;
}

export interface PreparePaymentDto {
  invoiceId?: string;
  recipientPublicKey: string;
  amount: string;
  assetCode: string;
  assetIssuer?: string;
  memo?: string;
}

export interface VerifyPaymentDto {
  paymentId: string;
  txHash: string;
  network: string;
}
