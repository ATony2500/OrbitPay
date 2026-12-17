import { EscrowDetail } from '@/components/escrow/EscrowDetail';

export default function EscrowDetailPage({ params }: { params: { id: string } }) {
  return <EscrowDetail id={params.id} />;
}
