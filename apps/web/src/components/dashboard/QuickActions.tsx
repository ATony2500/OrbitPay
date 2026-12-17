'use client';

import Link from 'next/link';
import { Plus, Send, QrCode, Lock } from 'lucide-react';

const ACTIONS = [
  { href: '/invoices/new', icon: Plus, label: 'New Invoice', color: 'text-electric-400' },
  { href: '/payments/send', icon: Send, label: 'Send Payment', color: 'text-violet-400' },
  { href: '/payments/receive', icon: QrCode, label: 'Receive', color: 'text-green-400' },
  { href: '/escrow/new', icon: Lock, label: 'New Escrow', color: 'text-yellow-400' },
];

export function QuickActions() {
  return (
    <div className="card">
      <h3 className="text-sm font-semibold text-white mb-4">Quick Actions</h3>
      <div className="grid grid-cols-2 gap-2">
        {ACTIONS.map(({ href, icon: Icon, label, color }) => (
          <Link
            key={href}
            href={href}
            className="flex flex-col items-center gap-2 bg-surface-DEFAULT hover:bg-surface-border rounded-xl p-3 transition-colors text-center"
          >
            <Icon size={20} className={color} />
            <span className="text-xs text-slate-300 font-medium">{label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
