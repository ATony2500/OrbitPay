import { api } from './client';

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: string;
  unitPrice: string;
  total: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  clientName: string;
  clientEmail?: string;
  currency: string;
  amount: string;
  dueDate: string;
  status: 'DRAFT' | 'PENDING' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  description?: string;
  paymentLink?: string;
  createdAt: string;
  updatedAt: string;
  items: InvoiceItem[];
}

export interface InvoicePage {
  items: Invoice[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface CreateInvoiceInput {
  clientName: string;
  clientEmail?: string;
  currency: 'USDC' | 'XLM' | 'EURC';
  amount: string;
  dueDate: string;
  description?: string;
  items?: Array<{ description: string; quantity: number; unitPrice: string }>;
}

export async function getInvoices(
  token: string,
  opts: { page?: number; status?: string } = {},
): Promise<InvoicePage> {
  const params = new URLSearchParams();
  if (opts.page) params.set('page', String(opts.page));
  if (opts.status) params.set('status', opts.status);
  return api.get<InvoicePage>(`/invoices?${params}`, token);
}

export async function getInvoice(token: string, id: string): Promise<Invoice> {
  return api.get<Invoice>(`/invoices/${id}`, token);
}

export async function createInvoice(token: string, data: CreateInvoiceInput): Promise<Invoice> {
  return api.post<Invoice>('/invoices', data, token);
}

export async function cancelInvoice(token: string, id: string): Promise<void> {
  return api.delete(`/invoices/${id}`, token);
}

export async function getPublicInvoice(token: string): Promise<Invoice> {
  return api.get<Invoice>(`/pay/${token}`);
}
