import { EscrowDetail } from '@/components/escrow/EscrowDetail';

export default async function EscrowDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EscrowDetail id={id} />;
}
