'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { useWalletStore } from '@/store/walletStore';
import { useAuthStore } from '@/store/authStore';
import { getRecentPayments } from '@/lib/api/wallets';
import { formatAmount } from '@orbitpay/shared';

export function TransactionHistory() {
  const { publicKey, isConnected } = useWalletStore();
  const { token } = useAuthStore();
  const [search, setSearch] = useState('');

  const { data: payments, isLoading } = useQuery({
    queryKey: ['all-payments', publicKey],
    queryFn: () => getRecentPayments(token!, 50),
    enabled: !!token && isConnected,
  });

  const filtered = (payments ?? []).filter(
    (p) =>
      !search ||
      p.txHash.toLowerCase().includes(search.toLowerCase()) ||
      p.from.toLowerCase().includes(search.toLowerCase()) ||
      p.to.toLowerCase().includes(search.toLowerCase()) ||
      p.assetCode.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Transactions</h1>
          <p className="text-slate-400 text-sm mt-1">Verified Stellar blockchain payments</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          placeholder="Search by hash, address or asset…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input pl-10"
        />
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-border">
                <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wide px-6 py-4">
                  Transaction
                </th>
                <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wide px-4 py-4">
                  Type
                </th>
                <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wide px-4 py-4">
                  Amount
                </th>
                <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wide px-4 py-4">
                  From / To
                </th>
                <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wide px-4 py-4">
                  Date
                </th>
                <th className="px-4 py-4" />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-6 py-4">
                        <div className="h-4 bg-surface-border rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : !filtered.length ? (
                <tr>
                  <td colSpan={6} className="text-center py-16 text-slate-500">
                    {search ? 'No transactions match your search.' : 'No transactions yet.'}
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const isIncoming = p.to === publicKey;
                  return (
                    <tr
                      key={p.id}
                      className="border-b border-surface-border last:border-0 hover:bg-surface-card/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <span className="font-mono text-slate-300 text-xs">
                          {p.txHash.slice(0, 10)}…{p.txHash.slice(-6)}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            isIncoming ? 'text-green-400' : 'text-blue-400'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${isIncoming ? 'bg-green-400' : 'bg-blue-400'}`}
                          />
                          {isIncoming ? 'Received' : 'Sent'}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`font-semibold ${isIncoming ? 'text-green-400' : 'text-slate-200'}`}
                        >
                          {isIncoming ? '+' : '-'}
                          {formatAmount(p.amount, p.assetCode)}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-slate-400">
                        {isIncoming
                          ? `${p.from.slice(0, 8)}…`
                          : `${p.to.slice(0, 8)}…`}
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-500">
                        {new Date(p.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-4">
                        <a
                          href={`https://stellar.expert/explorer/testnet/tx/${p.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-slate-500 hover:text-electric-400 transition-colors"
                          title="View on Stellar Expert"
                        >
                          <ExternalLink size={14} />
                        </a>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Count */}
      {!!filtered.length && (
        <p className="text-xs text-slate-500 text-center">
          Showing {filtered.length} transaction{filtered.length !== 1 ? 's' : ''} from Stellar Horizon
        </p>
      )}
    </div>
  );
}
