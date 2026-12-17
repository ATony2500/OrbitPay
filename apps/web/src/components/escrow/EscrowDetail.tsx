'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import {
  ArrowLeft, Lock, CheckCircle, Clock, ExternalLink,
  AlertTriangle, ChevronRight,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAuthStore } from '@/store/authStore';
import { useWalletStore } from '@/store/walletStore';
import {
  getEscrow, approveEscrowMilestone, releaseEscrowFunds,
  confirmApproved, confirmReleased, refundEscrow,
  type EscrowMilestone,
} from '@/lib/api/escrow';
import { useEscrowTx } from '@/hooks/useEscrowTx';
import { STELLAR_NETWORKS } from '@orbitpay/shared';

const MILESTONE_STATUS = {
  PENDING:  { icon: Clock,        color: 'text-yellow-400', label: 'Pending' },
  APPROVED: { icon: ChevronRight, color: 'text-electric-400', label: 'Approved' },
  PAID:     { icon: CheckCircle,  color: 'text-green-400',  label: 'Released' },
} as const;

export function EscrowDetail({ id }: { id: string }) {
  const { token } = useAuthStore();
  const { publicKey } = useWalletStore();
  const queryClient = useQueryClient();
  const escrowTx = useEscrowTx();

  const { data: escrow, isLoading, refetch } = useQuery({
    queryKey: ['escrow', id],
    queryFn: () => getEscrow(token!, id),
    enabled: !!token,
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        {[1, 2, 3].map((i) => <div key={i} className="card h-28 animate-pulse" />)}
      </div>
    );
  }
  if (!escrow) return <div className="text-slate-400 p-8">Escrow not found.</div>;

  const isPayer = escrow.payerPublicKey === publicKey;
  const isPayee = escrow.payeePublicKey === publicKey;
  const networkPassphrase = STELLAR_NETWORKS['testnet'].networkPassphrase;

  const handleApprove = async (milestone: EscrowMilestone) => {
    const result = await approveEscrowMilestone(token!, id, milestone.id);
    if (result.offChain) {
      // Off-chain demo mode — no Soroban tx needed
      await refetch();
      queryClient.invalidateQueries({ queryKey: ['escrows'] });
      return;
    }
    if (result.xdr) {
      await escrowTx.execute(result.xdr, networkPassphrase, async (txHash) => {
        await confirmApproved(token!, id, milestone.id, txHash);
      });
      await refetch();
      queryClient.invalidateQueries({ queryKey: ['escrows'] });
    }
  };

  const handleRelease = async (milestone: EscrowMilestone) => {
    const result = await releaseEscrowFunds(token!, id, milestone.id);
    if (result.offChain) {
      await refetch();
      queryClient.invalidateQueries({ queryKey: ['escrows'] });
      return;
    }
    if (result.xdr) {
      await escrowTx.execute(result.xdr, networkPassphrase, async (txHash) => {
        await confirmReleased(token!, id, milestone.id, txHash);
      });
      await refetch();
      queryClient.invalidateQueries({ queryKey: ['escrows'] });
    }
  };

  const handleRefund = async () => {
    if (!confirm('Return all funds to your wallet? This cannot be undone.')) return;
    const result = await refundEscrow(token!, id);
    await refetch();
  };

  const milestonesPaid  = escrow.milestones.filter((m) => m.status === 'PAID').length;
  const totalMilestones = escrow.milestones.length;
  const releasedAmount  = escrow.milestones
    .filter((m) => m.status === 'PAID')
    .reduce((sum, m) => sum + parseFloat(m.amount), 0);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/escrow" className="text-slate-400 hover:text-white transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white">
              {escrow.description ?? `Escrow ${id.slice(0, 8)}`}
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              {isPayer ? 'You are the client (payer)' : 'You are the freelancer (payee)'}
            </p>
          </div>
        </div>
        <span className={clsx(
          'text-xs font-medium px-3 py-1.5 rounded-full border',
          escrow.status === 'COMPLETED' ? 'text-green-400 bg-green-900/20 border-green-800' :
          escrow.status === 'ACTIVE'    ? 'text-electric-400 bg-electric-500/10 border-electric-700/50' :
          escrow.status === 'FUNDED'    ? 'text-blue-400 bg-blue-900/20 border-blue-800' :
          'text-yellow-400 bg-yellow-900/20 border-yellow-800'
        )}>
          {escrow.status}
        </span>
      </div>

      {/* Error from escrow tx */}
      {escrowTx.error && (
        <div className="flex gap-3 bg-red-900/30 border border-red-800 rounded-xl p-4">
          <AlertTriangle size={15} className="text-red-400 flex-shrink-0" />
          <p className="text-sm text-red-300">{escrowTx.error}</p>
        </div>
      )}

      {/* Loading state */}
      {escrowTx.isLoading && (
        <div className="flex items-center gap-3 bg-navy-900/50 border border-navy-700 rounded-xl p-4">
          <div className="w-4 h-4 border-2 border-electric-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-300">
            {escrowTx.step === 'signing' ? 'Approve in Freighter…' :
             escrowTx.step === 'submitting' ? 'Broadcasting to Stellar…' :
             'Confirming…'}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Milestones — main column */}
        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-sm font-semibold text-white">Milestones</h2>

          {/* Progress */}
          <div className="card py-4">
            <div className="flex justify-between text-xs text-slate-400 mb-2">
              <span>Progress</span>
              <span>{milestonesPaid}/{totalMilestones} released · {releasedAmount.toFixed(2)} {escrow.assetCode}</span>
            </div>
            <div className="h-2 bg-surface-DEFAULT rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-electric-500 to-violet-500 rounded-full transition-all duration-500"
                style={{ width: `${totalMilestones ? (milestonesPaid / totalMilestones) * 100 : 0}%` }}
              />
            </div>
          </div>

          {escrow.milestones.map((m) => {
            const cfg = MILESTONE_STATUS[m.status] ?? MILESTONE_STATUS.PENDING;
            const Icon = cfg.icon;

            const canApprove = isPayer && m.status === 'PENDING' &&
              (escrow.status === 'FUNDED' || escrow.status === 'ACTIVE');
            const canRelease = isPayee && m.status === 'APPROVED';

            return (
              <div key={m.id} className="card">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center bg-surface-DEFAULT ${cfg.color}`}>
                      <Icon size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{m.description}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={`text-xs font-medium ${cfg.color}`}>{cfg.label}</span>
                        {m.approvedAt && (
                          <span className="text-xs text-slate-500">
                            Approved {new Date(m.approvedAt).toLocaleDateString()}
                          </span>
                        )}
                        {m.releasedAt && (
                          <span className="text-xs text-slate-500">
                            Released {new Date(m.releasedAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm font-bold text-white">
                        {parseFloat(m.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </p>
                      <p className="text-xs text-slate-500">{escrow.assetCode}</p>
                    </div>
                    {canApprove && (
                      <button
                        onClick={() => handleApprove(m)}
                        disabled={escrowTx.isLoading}
                        className="btn-primary text-xs px-3 py-1.5 disabled:opacity-50"
                      >
                        Approve
                      </button>
                    )}
                    {canRelease && (
                      <button
                        onClick={() => handleRelease(m)}
                        disabled={escrowTx.isLoading}
                        className="btn-electric text-xs px-3 py-1.5 disabled:opacity-50"
                      >
                        Claim Funds
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Summary card */}
          <div className="card space-y-3">
            <h3 className="text-sm font-semibold text-white">Agreement Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Total</span>
                <span className="font-bold text-white">
                  {parseFloat(escrow.amount).toFixed(2)} {escrow.assetCode}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Released</span>
                <span className="text-green-400">{releasedAmount.toFixed(2)} {escrow.assetCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Remaining</span>
                <span className="text-white">
                  {(parseFloat(escrow.amount) - releasedAmount).toFixed(2)} {escrow.assetCode}
                </span>
              </div>
              <div className="border-t border-surface-border pt-2">
                <span className="text-slate-400 text-xs">Network</span>
                <p className="text-white text-xs">Stellar Testnet</p>
              </div>
              {escrow.contractId && (
                <div>
                  <span className="text-slate-400 text-xs">Contract</span>
                  <p className="font-mono text-xs text-electric-400 break-all">
                    {escrow.contractId}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Parties */}
          <div className="card space-y-3">
            <h3 className="text-sm font-semibold text-white">Parties</h3>
            {[
              { label: 'Client (Payer)', key: escrow.payerPublicKey },
              { label: 'Freelancer (Payee)', key: escrow.payeePublicKey },
            ].map(({ label, key }) => (
              <div key={label}>
                <p className="text-xs text-slate-500 mb-1">{label}</p>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-300 flex-1 truncate">
                    {key.slice(0, 10)}…{key.slice(-6)}
                  </span>
                  <a
                    href={`https://stellar.expert/explorer/testnet/account/${key}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-500 hover:text-electric-400 flex-shrink-0"
                  >
                    <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Refund button — payer only, funded with no approvals */}
          {isPayer && escrow.status === 'FUNDED' &&
            escrow.milestones.every((m) => m.status === 'PENDING') && (
            <button
              onClick={handleRefund}
              disabled={escrowTx.isLoading}
              className="btn-secondary w-full text-sm text-red-400 hover:text-red-300 hover:border-red-800"
            >
              Refund to Wallet
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
