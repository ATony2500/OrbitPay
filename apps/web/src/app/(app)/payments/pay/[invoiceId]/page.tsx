import { PayInvoice } from '@/components/payments/PayInvoice';

export default async function PayInvoicePage({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { invoiceId } = await params;
  return <PayInvoice invoiceId={invoiceId} />;
}
