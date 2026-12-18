import { api } from './client';

export interface ExtractInvoiceResult {
  clientName?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  dueDate?: string;
  currency?: string;
  amount?: string;
  description?: string;
  items?: Array<{ description: string; quantity: string; unitPrice: string }>;
  confidence: number;
}

export interface ReconcileResult {
  invoiceId: string;
  invoiceNumber: string;
  invoiceAmount: string;
  paymentAmount: string;
  assetMatch: boolean;
  amountMatch: boolean;
  recipientMatch: boolean;
  confidence: number;
  status: 'EXACT_MATCH' | 'PARTIAL_MATCH' | 'NO_MATCH';
  notes: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function extractInvoice(
  token: string,
  text: string,
): Promise<ExtractInvoiceResult> {
  return api.post<ExtractInvoiceResult>('/ai/extract-invoice', { text }, token);
}

export async function reconcilePayment(
  token: string,
  txHash: string,
  senderPublicKey: string,
): Promise<ReconcileResult[]> {
  return api.post<ReconcileResult[]>('/ai/reconcile', { txHash, senderPublicKey }, token);
}

export async function chat(
  token: string,
  messages: ChatMessage[],
): Promise<string> {
  const result = await api.post<{ response: string } | string>(
    '/ai/chat',
    { messages },
    token,
  );
  return typeof result === 'string' ? result : (result as any).response ?? (result as any);
}
