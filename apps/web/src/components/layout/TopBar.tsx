'use client';

import { Bell, ChevronDown } from 'lucide-react';
import { useWalletStore } from '@/store/walletStore';

export function TopBar() {
  const { publicKey, isConnected } = useWalletStore();

  const shortKey = publicKey
    ? `${publicKey.slice(0, 6)}...${publicKey.slice(-4)}`
    : null;

  return (
    <header className="h-16 bg-surface-card border-b border-surface-border flex items-center justify-between px-6">
      <div />

      <div className="flex items-center gap-3">
        {/* Notifications */}
        <button className="relative p-2 text-slate-400 hover:text-white transition-colors">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-electric-500 rounded-full" />
        </button>

        {/* Wallet status */}
        {isConnected && shortKey ? (
          <div className="flex items-center gap-2 bg-surface-DEFAULT border border-surface-border rounded-xl px-3 py-2 cursor-pointer hover:border-navy-500 transition-colors">
            <span className="w-2 h-2 bg-green-400 rounded-full" />
            <span className="text-sm text-slate-300 font-mono">{shortKey}</span>
            <ChevronDown size={14} className="text-slate-500" />
          </div>
        ) : (
          <a
            href="/auth/connect"
            className="btn-primary text-sm"
          >
            Connect Wallet
          </a>
        )}
      </div>
    </header>
  );
}
