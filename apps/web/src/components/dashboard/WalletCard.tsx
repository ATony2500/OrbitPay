'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Copy, ExternalLink, Wallet, LogOut } from 'lucide-react';
import Link from 'next/link';
import { useWalletStore } from '@/store/walletStore';
import { useAuthStore } from '@/store/authStore';
import { getBalances } from '@/lib/api/wallets';

export function WalletCard() {
  const { publicKey, isConnected, setBalances, disconnect } = useWalletStore();
  const { token, clearSession } = useAuthStore();

  const { data: balanceData } = useQuery({
    queryKey: ['wallet-balances', publicKey],
    queryFn: () => getBalances(token!),
    enabled: !!token && isConnected,
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (balanceData?.balances) setBalances(balanceData.balances);
  }, [balanceData, setBalances]);

  const handleDisconnect = () => {
    disconnect();
    clearSession();
  };

  if (!isConnected || !publicKey) {
    return (
      <div className="card text-center">
        <Wallet size={32} className="mx-auto text-slate-600 mb-3" />
        <p className="text-slate-300 font-medium text-sm mb-1">No Wallet Connected</p>
        <p className="text-slate-500 text-xs mb-4">
          Connect your Freighter wallet to start using OrbitPay.
        </p>
        <Link href="/auth/connect" className="btn-primary text-sm w-full block text-center">
          Connect Wallet
        </Link>
      </div>
    );
  }

  const balances = balanceData?.balances ?? [];
  const xlmBalance = balances.find((b) => b.isNative);
  const usdcBalance = balances.find((b) => b.assetCode === 'USDC');

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-white">Wallet</h3>
        <div className="flex items-center gap-2">
          <span className="badge-success">Connected</span>
          <button
            onClick={handleDisconnect}
            className="p-1 text-slate-500 hover:text-red-400 transition-colors"
            title="Disconnect"
          >
            <LogOut size={13} />
          </button>
        </div>
      </div>

      {/* Public key */}
      <div className="bg-surface-DEFAULT rounded-xl p-3 mb-4">
        <p className="text-xs text-slate-500 mb-1">Public Key</p>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-slate-300 truncate flex-1">
            {publicKey.slice(0, 10)}…{publicKey.slice(-8)}
          </span>
          <button
            onClick={() => navigator.clipboard.writeText(publicKey)}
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
            <span className="font-semibold text-white">
              {parseFloat(usdcBalance.balance).toFixed(2)}
            </span>
          </div>
        )}
        {xlmBalance && (
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">XLM</span>
            <span className="font-semibold text-white">
              {parseFloat(xlmBalance.balance).toFixed(4)}
            </span>
          </div>
        )}
        {!balances.length && (
          <p className="text-xs text-slate-500 text-center py-2">Loading balances…</p>
        )}
      </div>

      <Link href="/wallet" className="btn-secondary text-sm w-full block text-center mt-4">
        View Wallet
      </Link>
    </div>
  );
}
