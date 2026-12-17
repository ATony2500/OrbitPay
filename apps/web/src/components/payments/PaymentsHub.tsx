'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Send, QrCode, ArrowRightLeft, ExternalLink } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useWalletStore } from '@/store/walletStore';
import { getRecentPayments } from '@/lib/api/wallets';
import { formatAmount } from '@orbitpay/shared';

const ACTIONS = [
  { href: '/payments/send', icon: Send, label: 'Send Payment', desc: 'Send USDC or XLM', color: 'text-electric-400 bg-electric-500/10' },
  { href: '/payments/receive', icon: QrCode, label: 'Receive', desc: 'Show address & QR', color: 'text-green-400 bg-green-500/10' },
  { href: '/invoices/new', icon: ArrowRightLeft, label: 'Request Payment', desc: 'Create an invoice', color: 'text-violet-400 bg-violet-500/10' },
];

export function PaymentsHub() {
  const { token } = useAuthStore();
  const { publicKey, isConnected } = useWalletStore();

  const { data: payments, isLoading } = useQuery({
    queryKey: ['wallet-payments', publicKey],
    queryFn: () => getRecentPayments(token!, 10),
    enabled: !!token && isConnected,
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Payments</h1>
        <p className="text-slate-400 text-sm mt-1">Send, receive and track USDC on Stellar</p>
      </div>

      {/* Action cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {ACTIONS.map(({ href, icon: Icon, label, desc, color }) => (
          <Link
            key={href}
            href={href}
            className="card hover:border-navy-600 transition-colors group"
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${color}`}>
              <Icon size={20} />
            </div>
            <p className="text-sm font-semibold text-white group-hover:text-electric-400 transition-colors">
              {label}
            </p>
            <p className="text-xs text-slate-500 mt-1">{desc}</p>
          </Link>
        ))}
      </div>

      {/* Recent activity */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-white">Recent Activity</h2>
          <Link href="/transactions" className="text-sm text-electric-400 hover:text-electric-300">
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
          <div className="text-center py-10">
            <p className="text-slate-400 text-sm">No payments yet.</p>
            <p className="text-slate-500 text-xs mt-1">
              {isConnected ? 'Send your first payment above.' : 'Connect your wallet to get started.'}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {payments.map((p) => {
              const isIncoming = p.to === publicKey;
              return (
                <div key={p.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-DEFAULT transition-colors group">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${isIncoming ? 'bg-green-900/40 text-green-400' : 'bg-blue-900/40 text-blue-400'}`}>
                    {isIncoming ? '↓' : '↑'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-mono text-slate-300 truncate">
                      {isIncoming ? `From: ${p.from.slice(0, 8)}…` : `To: ${p.to.slice(0, 8)}…`}
                    </p>
                    <p className="text-xs text-slate-500">{new Date(p.createdAt).toLocaleString()}</p>
                  </div>
                  <span className={`text-sm font-semibold flex-shrink-0 ${isIncoming ? 'text-green-400' : 'text-slate-300'}`}>
                    {isIncoming ? '+' : '-'}{formatAmount(p.amount, p.assetCode)}
                  </span>
                  <a href={`https://stellar.expert/explorer/testnet/tx/${p.txHash}`} target="_blank" rel="noopener noreferrer" className="text-slate-600 hover:text-electric-400 opacity-0 group-hover:opacity-100 transition-all">
                    <ExternalLink size={13} />
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
