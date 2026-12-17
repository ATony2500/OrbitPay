import { InvoiceDetail } from '@/components/invoices/InvoiceDetail';

export default function InvoiceDetailPage({ params }: { params: { id: string } }) {
  return <InvoiceDetail id={params.id} />;
}
