import { PayInvoice } from '@/components/payments/PayInvoice';

export default function PayInvoicePage({ params }: { params: { invoiceId: string } }) {
  return <PayInvoice invoiceId={params.invoiceId} />;
}
