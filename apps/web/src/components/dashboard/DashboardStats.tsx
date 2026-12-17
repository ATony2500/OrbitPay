'use client';

import { TrendingUp, TrendingDown, Clock, FileText } from 'lucide-react';

// Placeholder data — will be replaced with real API calls in Stage 2
const STATS = [
  {
    label: 'Total Received',
    value: '$0.00',
    sub: 'USDC on Stellar Testnet',
    icon: TrendingUp,
    color: 'text-green-400',
    bg: 'bg-green-900/20',
  },
  {
    label: 'Total Sent',
    value: '$0.00',
    sub: 'This month',
    icon: TrendingDown,
    color: 'text-blue-400',
    bg: 'bg-blue-900/20',
  },
  {
    label: 'Pending Invoices',
    value: '0',
    sub: 'Awaiting payment',
    icon: Clock,
    color: 'text-yellow-400',
    bg: 'bg-yellow-900/20',
  },
  {
    label: 'Total Invoices',
    value: '0',
    sub: 'All time',
    icon: FileText,
    color: 'text-violet-400',
    bg: 'bg-violet-900/20',
  },
];

export function DashboardStats() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {STATS.map((s) => {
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
