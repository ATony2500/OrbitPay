'use client';

import { ExternalLink } from 'lucide-react';
import Link from 'next/link';

export function RecentTransactions() {
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-semibold text-white">Recent Transactions</h2>
        <Link href="/transactions" className="text-sm text-electric-400 hover:text-electric-300 transition-colors">
          View all
        </Link>
      </div>

      {/* Empty state */}
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="text-4xl mb-3">📭</div>
        <p className="text-slate-400 text-sm font-medium">No transactions yet</p>
        <p className="text-slate-500 text-xs mt-1">
          Connect your Stellar wallet and make your first payment
        </p>
        <Link href="/wallet" className="btn-primary text-sm mt-4">
          Connect Wallet
        </Link>
      </div>
    </div>
  );
}

interface TransactionRowProps {
  txHash: string;
  amount: string;
  asset: string;
  direction: 'in' | 'out';
  status: 'confirmed' | 'pending' | 'failed';
  createdAt: string;
  network: 'testnet' | 'mainnet';
}

export function TransactionRow({
  txHash,
  amount,
  asset,
  direction,
  status,
  createdAt,
  network,
}: TransactionRowProps) {
  const explorerBase =
    network === 'testnet'
      ? 'https://stellar.expert/explorer/testnet/tx'
      : 'https://stellar.expert/explorer/public/tx';

  const statusBadge =
    status === 'confirmed'
      ? 'badge-success'
      : status === 'pending'
        ? 'badge-pending'
        : 'badge-failed';

  return (
    <div className="flex items-center justify-between py-3 border-b border-surface-border last:border-0">
      <div className="flex items-center gap-3">
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
            direction === 'in' ? 'bg-green-900/40 text-green-400' : 'bg-blue-900/40 text-blue-400'
          }`}
        >
          {direction === 'in' ? '↓' : '↑'}
        </div>
        <div>
          <p className="text-sm font-mono text-slate-300">
            {txHash.slice(0, 8)}...{txHash.slice(-6)}
          </p>
          <p className="text-xs text-slate-500">{new Date(createdAt).toLocaleString()}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span
          className={`text-sm font-semibold ${direction === 'in' ? 'text-green-400' : 'text-slate-300'}`}
        >
          {direction === 'in' ? '+' : '-'}
          {amount} {asset}
        </span>
        <span className={statusBadge}>{status}</span>
        <a
          href={`${explorerBase}/${txHash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-slate-500 hover:text-electric-400 transition-colors"
        >
          <ExternalLink size={14} />
        </a>
      </div>
    </div>
  );
}
