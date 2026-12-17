'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Plus, Lock, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { clsx } from 'clsx';
import { useAuthStore } from '@/store/authStore';
import { useWalletStore } from '@/store/walletStore';
import { getEscrows, type Escrow } from '@/lib/api/escrow';

const STATUS_CONFIG = {
  CREATED:  { icon: Clock,        color: 'text-yellow-400', bg: 'bg-yellow-900/20', label: 'Created' },
  FUNDED:   { icon: Lock,         color: 'text-blue-400',   bg: 'bg-blue-900/20',   label: 'Funded' },
  ACTIVE:   { icon: Clock,        color: 'text-electric-400', bg: 'bg-electric-500/10', label: 'Active' },
  COMPLETED:{ icon: CheckCircle,  color: 'text-green-400',  bg: 'bg-green-900/20',  label: 'Completed' },
  REFUNDED: { icon: AlertTriangle,color: 'text-slate-400',  bg: 'bg-slate-800',     label: 'Refunded' },
} as const;

export function EscrowHub() {
  const { token } = useAuthStore();
  const { publicKey } = useWalletStore();

  const { data: escrows, isLoading } = useQuery({
    queryKey: ['escrows'],
    queryFn: () => getEscrows(token!),
    enabled: !!token,
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Escrow</h1>
          <p className="text-slate-400 text-sm mt-1">
            Milestone-based payments via Soroban smart contracts
          </p>
        </div>
        <Link href="/escrow/new" className="btn-primary flex items-center gap-2">
          <Plus size={16} />
          New Escrow
        </Link>
      </div>

      {/* Soroban notice */}
      <div className="flex gap-3 bg-violet-900/20 border border-violet-800/50 rounded-xl p-4">
        <Lock size={16} className="text-violet-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-white">Soroban Smart Contracts</p>
          <p className="text-xs text-slate-400 mt-1">
            Funds are held on-chain by the OrbitPay escrow contract. Only the payer can approve milestones.
            Only the payee can claim released funds. No manual override is possible.
          </p>
        </div>
      </div>

      {/* Escrow list */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card h-24 animate-pulse" />
          ))}
        </div>
      ) : !escrows?.length ? (
        <div className="card text-center py-16">
          <Lock size={48} className="mx-auto text-slate-700 mb-4" />
          <p className="text-slate-300 font-medium">No escrow agreements yet</p>
          <p className="text-slate-500 text-sm mt-1">
            Create an escrow to protect a freelance agreement with smart contracts
          </p>
          <Link href="/escrow/new" className="btn-primary text-sm mt-6 inline-block">
            Create Escrow
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {escrows.map((e) => (
            <EscrowCard key={e.id} escrow={e} myPublicKey={publicKey ?? ''} />
          ))}
        </div>
      )}
    </div>
  );
}

function EscrowCard({ escrow, myPublicKey }: { escrow: Escrow; myPublicKey: string }) {
  const cfg = STATUS_CONFIG[escrow.status] ?? STATUS_CONFIG.CREATED;
  const Icon = cfg.icon;
  const isPayer = escrow.payerPublicKey === myPublicKey;
  const role = isPayer ? 'Client' : 'Freelancer';

  const milestonesTotal = escrow.milestones.length;
  const milestonesPaid = escrow.milestones.filter((m) => m.status === 'PAID').length;

  return (
    <Link href={`/escrow/${escrow.id}`} className="card block hover:border-navy-600 transition-colors">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${cfg.bg}`}>
            <Icon size={18} className={cfg.color} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-white">
                {escrow.description ?? `Escrow ${escrow.id.slice(0, 8)}`}
              </p>
              <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${cfg.bg} ${cfg.color}`}>
                {cfg.label}
              </span>
              <span className="text-xs text-slate-500 bg-surface-DEFAULT px-2 py-0.5 rounded-full">
                {role}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {milestonesPaid}/{milestonesTotal} milestones released ·{' '}
              {new Date(escrow.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-base font-bold text-white">
            {parseFloat(escrow.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500">{escrow.assetCode}</p>
        </div>
      </div>

      {/* Milestone progress bar */}
      {milestonesTotal > 0 && (
        <div className="mt-4">
          <div className="flex justify-between text-xs text-slate-500 mb-1.5">
            <span>Progress</span>
            <span>{milestonesPaid}/{milestonesTotal}</span>
          </div>
          <div className="h-1.5 bg-surface-DEFAULT rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-electric-500 to-violet-500 rounded-full transition-all"
              style={{ width: `${(milestonesPaid / milestonesTotal) * 100}%` }}
            />
          </div>
        </div>
      )}
    </Link>
  );
}
