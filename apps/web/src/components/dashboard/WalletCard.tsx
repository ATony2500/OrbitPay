'use client';

import { Copy, ExternalLink, Wallet } from 'lucide-react';
import { useWalletStore } from '@/store/walletStore';
import Link from 'next/link';

export function WalletCard() {
  const { publicKey, isConnected, balances } = useWalletStore();

  const copyKey = () => {
    if (publicKey) {
      navigator.clipboard.writeText(publicKey);
    }
  };

  if (!isConnected || !publicKey) {
    return (
      <div className="card text-center">
        <Wallet size={32} className="mx-auto text-slate-600 mb-3" />
        <p className="text-slate-300 font-medium text-sm mb-1">No Wallet Connected</p>
        <p className="text-slate-500 text-xs mb-4">
          Connect your Freighter wallet to start using OrbitPay
        </p>
        <Link href="/auth/connect" className="btn-primary text-sm w-full block text-center">
          Connect Wallet
        </Link>
      </div>
    );
  }

  const xlmBalance = balances.find((b) => b.isNative);
  const usdcBalance = balances.find((b) => b.assetCode === 'USDC');

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-white">Wallet</h3>
        <span className="badge-success">Connected</span>
      </div>

      {/* Public key */}
      <div className="bg-surface-DEFAULT rounded-xl p-3 mb-4">
        <p className="text-xs text-slate-500 mb-1">Public Key</p>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-slate-300 truncate">
            {publicKey.slice(0, 10)}...{publicKey.slice(-8)}
          </span>
          <button
            onClick={copyKey}
            className="text-slate-500 hover:text-white transition-colors flex-shrink-0"
          >
            <Copy size={13} />
          </button>
          <a
            href={`https://stellar.expert/explorer/testnet/account/${publicKey}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-500 hover:text-electric-400 transition-colors flex-shrink-0"
          >
            <ExternalLink size={13} />
          </a>
        </div>
      </div>

      {/* Balances */}
      <div className="space-y-2">
        {usdcBalance && (
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">USDC</span>
            <span className="font-semibold text-white">{parseFloat(usdcBalance.balance).toFixed(2)}</span>
          </div>
        )}
        {xlmBalance && (
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">XLM</span>
            <span className="font-semibold text-white">{parseFloat(xlmBalance.balance).toFixed(4)}</span>
          </div>
        )}
        {balances.length === 0 && (
          <p className="text-xs text-slate-500 text-center py-2">Loading balances…</p>
        )}
      </div>
    </div>
  );
}
