'use client';

import { useQuery } from '@tanstack/react-query';
import { ExternalLink, TrendingUp, TrendingDown } from 'lucide-react';
import Link from 'next/link';
import { useWalletStore } from '@/store/walletStore';
import { useAuthStore } from '@/store/authStore';
import { getRecentPayments } from '@/lib/api/wallets';
import { formatAmount } from '@orbitpay/shared';

export function RecentTransactions() {
  const { publicKey, isConnected } = useWalletStore();
  const { token } = useAuthStore();

  const { data: payments, isLoading } = useQuery({
    queryKey: ['wallet-payments', publicKey],
    queryFn: () => getRecentPayments(token!, 5),
    enabled: !!token && isConnected,
  });

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-semibold text-white">Recent Transactions</h2>
        <Link
          href="/transactions"
          className="text-sm text-electric-400 hover:text-electric-300 transition-colors"
        >
          View all
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 bg-surface-DEFAULT rounded-xl animate-pulse" />
          ))}
        </div>
      ) : !payments?.length ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="text-4xl mb-3">📭</div>
          <p className="text-slate-400 text-sm font-medium">No transactions yet</p>
          <p className="text-slate-500 text-xs mt-1">
            {isConnected
              ? 'Your Stellar payments will appear here'
              : 'Connect your wallet to see transactions'}
          </p>
          {!isConnected && (
            <Link href="/auth/connect" className="btn-primary text-sm mt-4">
              Connect Wallet
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-1">
          {payments.map((p) => {
            const isIncoming = p.to === publicKey;
            return (
              <div
                key={p.id}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-DEFAULT transition-colors group"
              >
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                    isIncoming ? 'bg-green-900/40' : 'bg-blue-900/40'
                  }`}
                >
                  {isIncoming ? (
                    <TrendingUp size={15} className="text-green-400" />
                  ) : (
                    <TrendingDown size={15} className="text-blue-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-mono text-slate-300 truncate">
                    {p.txHash.slice(0, 10)}…{p.txHash.slice(-6)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {new Date(p.createdAt).toLocaleString()}
                  </p>
                </div>
                <span
                  className={`text-sm font-semibold flex-shrink-0 ${isIncoming ? 'text-green-400' : 'text-slate-300'}`}
                >
                  {isIncoming ? '+' : '-'}
                  {formatAmount(p.amount, p.assetCode)}
                </span>
                <a
                  href={`https://stellar.expert/explorer/testnet/tx/${p.txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-600 hover:text-electric-400 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <ExternalLink size={13} />
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
