export type InvoiceStatus = 'draft' | 'pending' | 'paid' | 'overdue' | 'cancelled';
export type Currency = 'USDC' | 'XLM' | 'EURC';

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  description: string;
  quantity: number;
  unitPrice: string; // decimal string
}

export interface Invoice {
  id: string;
  userId: string;
  invoiceNumber: string;
  clientName: string;
  clientEmail?: string;
  currency: Currency;
  amount: string; // decimal string — never float
  dueDate: string;
  status: InvoiceStatus;
  description?: string;
  items: InvoiceItem[];
  paymentLink?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateInvoiceDto {
  clientName: string;
  clientEmail?: string;
  currency: Currency;
  amount: string;
  dueDate: string;
  description?: string;
  items?: Array<{
    description: string;
    quantity: number;
    unitPrice: string;
  }>;
}
