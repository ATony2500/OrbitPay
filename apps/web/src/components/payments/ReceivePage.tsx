'use client';

import { useEffect, useRef } from 'react';
import { Copy, ExternalLink, Plus } from 'lucide-react';
import Link from 'next/link';
import { useWalletStore } from '@/store/walletStore';

export function ReceivePage() {
  const { publicKey, isConnected } = useWalletStore();
  const qrRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!publicKey || !qrRef.current) return;
    import('qrcode').then(({ toCanvas }) => {
      toCanvas(qrRef.current!, publicKey, {
        width: 220,
        color: { dark: '#f1f5f9', light: '#1e293b' },
      });
    });
  }, [publicKey]);

  if (!isConnected || !publicKey) {
    return (
      <div className="max-w-md mx-auto card text-center py-12">
        <p className="text-slate-400">Connect your wallet to generate a receive QR code.</p>
        <Link href="/auth/connect" className="btn-primary text-sm mt-4 inline-block">
          Connect Wallet
        </Link>
      </div>
    );
  }

  const copy = () => navigator.clipboard.writeText(publicKey);

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Receive Payment</h1>
        <p className="text-slate-400 text-sm mt-1">Share your address or QR code</p>
      </div>

      <div className="card text-center space-y-5">
        <canvas ref={qrRef} className="rounded-2xl mx-auto" />

        <div className="bg-surface-DEFAULT rounded-xl p-4">
          <p className="text-xs text-slate-500 mb-2">Your Stellar Address</p>
          <p className="font-mono text-sm text-slate-200 break-all leading-relaxed">{publicKey}</p>
        </div>

        <div className="flex gap-3">
          <button onClick={copy} className="btn-secondary flex-1 flex items-center justify-center gap-2 text-sm">
            <Copy size={14} /> Copy Address
          </button>
          <a
            href={`https://stellar.expert/explorer/testnet/account/${publicKey}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary flex items-center justify-center gap-2 text-sm px-4"
          >
            <ExternalLink size={14} />
          </a>
        </div>
      </div>

      {/* Quick create invoice */}
      <div className="card">
        <p className="text-sm font-medium text-white mb-1">Need a specific amount?</p>
        <p className="text-xs text-slate-400 mb-4">
          Create an invoice to request an exact payment with a shareable link and QR code.
        </p>
        <Link href="/invoices/new" className="btn-primary flex items-center justify-center gap-2 text-sm">
          <Plus size={14} /> Create Invoice
        </Link>
      </div>
    </div>
  );
}
