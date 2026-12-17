'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, ExternalLink, AlertTriangle } from 'lucide-react';
import { useWalletStore } from '@/store/walletStore';

export default function ConnectWalletPage() {
  const router = useRouter();
  const { setWallet, setConnecting } = useWalletStore();
  const [status, setStatus] = useState<'idle' | 'connecting' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  const connectFreighter = async () => {
    setStatus('connecting');
    setConnecting(true);
    setError(null);

    try {
      // Dynamic import to avoid SSR issues with browser extension APIs
      const { isConnected, getPublicKey, requestAccess } = await import('@stellar/freighter-api');

      const connected = await isConnected();
      if (!connected) {
        setError(
          'Freighter wallet is not installed. Please install it from freighter.app and reload.',
        );
        setStatus('error');
        setConnecting(false);
        return;
      }

      await requestAccess();
      const publicKey = await getPublicKey();

      if (!publicKey) {
        setError('Could not retrieve public key. Please approve the connection in Freighter.');
        setStatus('error');
        setConnecting(false);
        return;
      }

      setWallet(publicKey, 'testnet');
      router.push('/dashboard');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Connection failed. Please try again.';
      setError(message);
      setStatus('error');
      setConnecting(false);
    }
  };

  return (
    <main className="min-h-screen bg-orbit-gradient flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <span className="text-4xl">🌐</span>
          <h1 className="text-2xl font-bold text-white mt-3">Connect to OrbitPay</h1>
          <p className="text-slate-400 text-sm mt-2">
            Connect your Stellar wallet to send payments, create invoices and manage escrow
            agreements.
          </p>
        </div>

        <div className="card space-y-4">
          {/* Security notice */}
          <div className="flex gap-3 bg-navy-900/60 border border-navy-700 rounded-xl p-4">
            <Shield size={18} className="text-green-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-white">Your keys stay yours</p>
              <p className="text-xs text-slate-400 mt-1">
                OrbitPay never requests your secret key or recovery phrase. All signing happens in
                your wallet extension.
              </p>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="flex gap-3 bg-red-900/30 border border-red-800 rounded-xl p-4">
              <AlertTriangle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-300">{error}</p>
            </div>
          )}

          {/* Freighter */}
          <button
            onClick={connectFreighter}
            disabled={status === 'connecting'}
            className="w-full flex items-center gap-4 bg-surface-DEFAULT hover:bg-surface-border border border-surface-border rounded-xl p-4 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-left"
          >
            <div className="w-10 h-10 bg-navy-700 rounded-xl flex items-center justify-center text-xl flex-shrink-0">
              🔭
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-white">Freighter Wallet</p>
              <p className="text-xs text-slate-400">Official Stellar browser extension</p>
            </div>
            {status === 'connecting' && (
              <div className="w-4 h-4 border-2 border-electric-400 border-t-transparent rounded-full animate-spin" />
            )}
          </button>

          <p className="text-center text-xs text-slate-500">
            Don&apos;t have Freighter?{' '}
            <a
              href="https://www.freighter.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-electric-400 hover:text-electric-300 inline-flex items-center gap-1"
            >
              Install it here <ExternalLink size={11} />
            </a>
          </p>

          {/* Testnet notice */}
          <div className="bg-yellow-900/20 border border-yellow-800/50 rounded-xl p-3 text-center">
            <p className="text-xs text-yellow-400">
              ⚠️ OrbitPay is running on Stellar Testnet. No real funds are used.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
