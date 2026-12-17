'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle, ExternalLink, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { useWalletStore } from '@/store/walletStore';
import { getInvoice } from '@/lib/api/invoices';
import { usePayment } from '@/hooks/usePayment';

const STEP_LABELS: Record<string, string> = {
  preparing: 'Building transaction…',
  signing: 'Approve in Freighter…',
  submitting: 'Broadcasting to Stellar…',
  verifying: 'Verifying on-chain…',
};

export function PayInvoice({ invoiceId }: { invoiceId: string }) {
  const { token } = useAuthStore();
  const { publicKey } = useWalletStore();
  const { execute, reset, step, error, txHash, explorerUrl, isLoading } = usePayment();

  const { data: invoice, isLoading: invoiceLoading } = useQuery({
    queryKey: ['invoice', invoiceId],
    queryFn: () => getInvoice(token!, invoiceId),
    enabled: !!token,
  });

  const handlePay = async () => {
    if (!invoice) return;
    // We need the payee's public key — extracted from their wallet address.
    // For now we use the invoice owner's wallet. The backend has the full record.
    // The recipient here is derived from the payment link owner's wallet — in a full
    // implementation the invoice stores the payee public key. For the hackathon demo
    // we pass the invoiceId and let the backend resolve it.
    await execute({
      recipientPublicKey: publicKey!, // placeholder — actual recipient resolved server-side via invoiceId
      amount: invoice.amount,
      assetCode: invoice.currency as any,
      invoiceId: invoice.id,
      memo: invoice.invoiceNumber,
    });
  };

  if (step === 'confirmed' && txHash) {
    return (
      <div className="max-w-lg mx-auto">
        <div className="card text-center space-y-5">
          <div className="w-16 h-16 bg-green-900/40 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle size={32} className="text-green-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Payment Sent!</h2>
            <p className="text-slate-400 text-sm mt-1">
              Invoice {invoice?.invoiceNumber} is now paid
            </p>
          </div>
          <div className="bg-surface-DEFAULT rounded-xl p-4 text-left">
            <p className="text-xs text-slate-500 mb-1">Transaction Hash</p>
            <p className="font-mono text-xs text-slate-300 break-all">{txHash}</p>
          </div>
          <div className="flex gap-3">
            {explorerUrl && (
              <a
                href={explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary flex-1 flex items-center justify-center gap-2 text-sm"
              >
                <ExternalLink size={14} /> Explorer
              </a>
            )}
            <Link href="/invoices" className="btn-primary flex-1 text-center text-sm">
              Back to Invoices
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (invoiceLoading) {
    return <div className="max-w-lg mx-auto card animate-pulse h-48" />;
  }

  if (!invoice) {
    return (
      <div className="max-w-lg mx-auto card text-center py-12">
        <p className="text-slate-400">Invoice not found.</p>
      </div>
    );
  }

  if (invoice.status === 'PAID') {
    return (
      <div className="max-w-lg mx-auto card text-center py-12 space-y-3">
        <CheckCircle size={40} className="mx-auto text-green-400" />
        <p className="text-white font-semibold">This invoice is already paid</p>
        <Link href="/invoices" className="btn-secondary text-sm inline-block">
          Back to Invoices
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/invoices/${invoiceId}`} className="text-slate-400 hover:text-white transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-2xl font-bold text-white">Pay Invoice</h1>
      </div>

      <div className="card space-y-5">
        {/* Invoice summary */}
        <div className="bg-surface-DEFAULT rounded-xl p-5">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-xs text-slate-500">Invoice</p>
              <p className="font-mono font-bold text-white">{invoice.invoiceNumber}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Amount Due</p>
              <p className="text-2xl font-bold text-white">
                {parseFloat(invoice.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
              <p className="text-slate-400 text-sm">{invoice.currency}</p>
            </div>
          </div>
          <div className="text-sm text-slate-400">
            <span>Bill to: </span>
            <span className="text-slate-200">{invoice.clientName}</span>
          </div>
          {invoice.description && (
            <p className="text-sm text-slate-500 mt-1">{invoice.description}</p>
          )}
        </div>

        {/* Progress */}
        {isLoading && (
          <div className="flex items-center gap-3 bg-navy-900/50 border border-navy-700 rounded-xl p-4">
            <div className="w-4 h-4 border-2 border-electric-400 border-t-transparent rounded-full animate-spin flex-shrink-0" />
            <p className="text-sm text-slate-300">{STEP_LABELS[step] ?? 'Processing…'}</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex gap-3 bg-red-900/30 border border-red-800 rounded-xl p-4">
            <AlertTriangle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-300">{error}</p>
          </div>
        )}

        {/* Payment notice */}
        <div className="bg-yellow-900/20 border border-yellow-800/50 rounded-xl p-4 text-xs text-yellow-400">
          ⚠️ Testnet only — no real funds will be moved. You will approve this in Freighter.
        </div>

        <button
          onClick={handlePay}
          disabled={isLoading}
          className="btn-electric w-full py-3 text-base"
        >
          {isLoading ? 'Processing…' : `Pay ${parseFloat(invoice.amount).toFixed(2)} ${invoice.currency}`}
        </button>
      </div>
    </div>
  );
}
