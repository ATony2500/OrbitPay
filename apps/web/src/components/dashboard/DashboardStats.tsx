'use client';

import { useQuery } from '@tanstack/react-query';
import { TrendingUp, TrendingDown, Clock, FileText } from 'lucide-react';
import { useWalletStore } from '@/store/walletStore';
import { useAuthStore } from '@/store/authStore';
import { getBalances } from '@/lib/api/wallets';
import { getRecentPayments } from '@/lib/api/wallets';

export function DashboardStats() {
  const { publicKey, isConnected } = useWalletStore();
  const { token } = useAuthStore();

  const { data: balanceData } = useQuery({
    queryKey: ['wallet-balances', publicKey],
    queryFn: () => getBalances(token!),
    enabled: !!token && isConnected,
  });

  const { data: payments } = useQuery({
    queryKey: ['wallet-payments', publicKey],
    queryFn: () => getRecentPayments(token!, 50),
    enabled: !!token && isConnected,
  });

  const usdcBalance =
    balanceData?.balances.find((b) => b.assetCode === 'USDC')?.balance ?? '0';

  const received = (payments ?? [])
    .filter((p) => p.to === publicKey)
    .reduce((sum, p) => sum + parseFloat(p.amount), 0);

  const sent = (payments ?? [])
    .filter((p) => p.from === publicKey)
    .reduce((sum, p) => sum + parseFloat(p.amount), 0);

  const stats = [
    {
      label: 'USDC Balance',
      value: `$${parseFloat(usdcBalance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      sub: 'Available',
      icon: TrendingUp,
      color: 'text-green-400',
      bg: 'bg-green-900/20',
    },
    {
      label: 'Total Received',
      value: `$${received.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      sub: 'All time',
      icon: TrendingUp,
      color: 'text-blue-400',
      bg: 'bg-blue-900/20',
    },
    {
      label: 'Total Sent',
      value: `$${sent.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      sub: 'All time',
      icon: TrendingDown,
      color: 'text-violet-400',
      bg: 'bg-violet-900/20',
    },
    {
      label: 'Transactions',
      value: String(payments?.length ?? 0),
      sub: 'From Stellar Horizon',
      icon: FileText,
      color: 'text-yellow-400',
      bg: 'bg-yellow-900/20',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {stats.map((s) => {
        const Icon = s.icon;
        return (
          <div key={s.label} className="stat-card">
            <div className="flex items-center justify-between mb-3">
              <span className="stat-label">{s.label}</span>
              <div className={`${s.bg} ${s.color} p-2 rounded-lg`}>
                <Icon size={16} />
              </div>
            </div>
            <div className="stat-value">{s.value}</div>
            <div className="text-xs text-slate-500 mt-1">{s.sub}</div>
          </div>
        );
      })}
    </div>
  );
}
