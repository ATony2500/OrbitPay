'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Copy, RefreshCw, Wallet, TrendingUp, TrendingDown } from 'lucide-react';
import Link from 'next/link';
import { useWalletStore } from '@/store/walletStore';
import { useAuthStore } from '@/store/authStore';
import { getBalances } from '@/lib/api/wallets';
import { getRecentPayments } from '@/lib/api/wallets';
import { formatAmount } from '@orbitpay/shared';

export function WalletDashboard() {
  const { publicKey, isConnected, setBalances } = useWalletStore();
  const { token } = useAuthStore();

  const {
    data: balanceData,
    isLoading: balancesLoading,
    refetch: refetchBalances,
  } = useQuery({
    queryKey: ['wallet-balances', publicKey],
    queryFn: () => getBalances(token!),
    enabled: !!token && isConnected,
    refetchInterval: 30_000, // poll every 30s
  });

  const { data: payments, isLoading: paymentsLoading } = useQuery({
    queryKey: ['wallet-payments', publicKey],
    queryFn: () => getRecentPayments(token!, 15),
    enabled: !!token && isConnected,
  });

  useEffect(() => {
    if (balanceData?.balances) {
      setBalances(balanceData.balances);
    }
  }, [balanceData, setBalances]);

  if (!isConnected || !publicKey) {
    return (
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-6">Wallet</h1>
        <div className="card text-center py-16">
          <Wallet size={48} className="mx-auto text-slate-600 mb-4" />
          <p className="text-slate-300 font-medium mb-2">No wallet connected</p>
          <p className="text-slate-500 text-sm mb-6">
            Connect your Freighter wallet to view balances and transaction history.
          </p>
          <Link href="/auth/connect" className="btn-primary">
            Connect Wallet
          </Link>
        </div>
      </div>
    );
  }

  const shortKey = `${publicKey.slice(0, 8)}...${publicKey.slice(-8)}`;
  const explorerUrl = `https://stellar.expert/explorer/testnet/account/${publicKey}`;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Wallet</h1>
          <p className="text-slate-400 text-sm mt-1">Stellar Testnet</p>
        </div>
        <button
          onClick={() => refetchBalances()}
          className="btn-secondary flex items-center gap-2 text-sm"
        >
          <RefreshCw size={14} className={balancesLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Public key card */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-white">Stellar Address</h2>
          <span className="badge-success">Connected</span>
        </div>
        <div className="bg-surface-DEFAULT rounded-xl p-4 flex items-center gap-3">
          <span className="font-mono text-sm text-slate-300 flex-1 break-all">{publicKey}</span>
          <div className="flex gap-2 flex-shrink-0">
            <button
              onClick={() => navigator.clipboard.writeText(publicKey)}
              className="p-2 text-slate-500 hover:text-white transition-colors rounded-lg hover:bg-surface-border"
              title="Copy address"
            >
              <Copy size={15} />
            </button>
            <a
              href={explorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 text-slate-500 hover:text-electric-400 transition-colors rounded-lg hover:bg-surface-border"
              title="View on Stellar Expert"
            >
              <ExternalLink size={15} />
            </a>
          </div>
        </div>
      </div>

      {/* Balances */}
      <div className="card">
        <h2 className="text-sm font-semibold text-white mb-4">Balances</h2>
        {balancesLoading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-14 bg-surface-DEFAULT rounded-xl animate-pulse" />
            ))}
          </div>
        ) : !balanceData?.balances?.length ? (
          <div className="text-center py-8">
            <p className="text-slate-400 text-sm">No balances found.</p>
            <p className="text-slate-500 text-xs mt-1">
              Fund your testnet account via{' '}
              <a
                href={`https://friendbot.stellar.org/?addr=${publicKey}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-electric-400 hover:underline"
              >
                Friendbot
              </a>
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {balanceData.balances.map((b) => (
              <div
                key={b.asset}
                className="flex items-center justify-between bg-surface-DEFAULT rounded-xl p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-navy-700 flex items-center justify-center text-sm font-bold text-white">
                    {b.assetCode.slice(0, 3)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{b.assetCode}</p>
                    <p className="text-xs text-slate-500">
                      {b.isNative ? 'Stellar Native' : `Issuer: ${b.assetIssuer?.slice(0, 8)}…`}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-white">
                    {parseFloat(b.balance).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 7,
                    })}
                  </p>
                  <p className="text-xs text-slate-500">{b.assetCode}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent payments from Horizon */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-white">Recent Payments</h2>
          <Link href="/transactions" className="text-sm text-electric-400 hover:text-electric-300">
            View all
          </Link>
        </div>

        {paymentsLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-surface-DEFAULT rounded-xl animate-pulse" />
            ))}
          </div>
        ) : !payments?.length ? (
          <div className="text-center py-8">
            <p className="text-slate-400 text-sm">No payments yet.</p>
          </div>
        ) : (
          <div className="space-y-1">
            {payments.map((p) => {
              const isIncoming = p.to === publicKey;
              return (
                <div
                  key={p.id}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-DEFAULT transition-colors"
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                      isIncoming ? 'bg-green-900/40' : 'bg-blue-900/40'
                    }`}
                  >
                    {isIncoming ? (
                      <TrendingUp size={16} className="text-green-400" />
                    ) : (
                      <TrendingDown size={16} className="text-blue-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-mono text-slate-300 truncate">
                      {isIncoming
                        ? `From: ${p.from.slice(0, 8)}…`
                        : `To: ${p.to.slice(0, 8)}…`}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(p.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p
                      className={`text-sm font-semibold ${isIncoming ? 'text-green-400' : 'text-slate-300'}`}
                    >
                      {isIncoming ? '+' : '-'}
                      {formatAmount(p.amount, p.assetCode)}
                    </p>
                  </div>
                  <a
                    href={`https://stellar.expert/explorer/testnet/tx/${p.txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-600 hover:text-electric-400 transition-colors"
                  >
                    <ExternalLink size={13} />
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Testnet tools */}
      <div className="card">
        <h2 className="text-sm font-semibold text-white mb-4">Testnet Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href={`https://friendbot.stellar.org/?addr=${publicKey}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 bg-surface-DEFAULT hover:bg-surface-border rounded-xl p-4 transition-colors"
          >
            <span className="text-2xl">🤖</span>
            <div>
              <p className="text-sm font-medium text-white">Friendbot</p>
              <p className="text-xs text-slate-500">Fund account with testnet XLM</p>
            </div>
            <ExternalLink size={13} className="ml-auto text-slate-500" />
          </a>
          <a
            href={explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 bg-surface-DEFAULT hover:bg-surface-border rounded-xl p-4 transition-colors"
          >
            <span className="text-2xl">🔍</span>
            <div>
              <p className="text-sm font-medium text-white">Stellar Expert</p>
              <p className="text-xs text-slate-500">View full account on explorer</p>
            </div>
            <ExternalLink size={13} className="ml-auto text-slate-500" />
          </a>
        </div>
      </div>
    </div>
  );
}
