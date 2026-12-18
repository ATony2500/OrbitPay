'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRightLeft, CheckCircle, AlertTriangle, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { useWalletStore } from '@/store/walletStore';
import { reconcilePayment, type ReconcileResult } from '@/lib/api/ai';

const STATUS_CONFIG = {
  EXACT_MATCH:   { color: 'text-green-400',   bg: 'bg-green-900/20',   border: 'border-green-800',   label: 'Exact Match' },
  PARTIAL_MATCH: { color: 'text-yellow-400',  bg: 'bg-yellow-900/20',  border: 'border-yellow-800',  label: 'Partial Match' },
  NO_MATCH:      { color: 'text-red-400',      bg: 'bg-red-900/20',     border: 'border-red-800',     label: 'No Match' },
};

export function ReconciliationPanel() {
  const { token } = useAuthStore();
  const { publicKey } = useWalletStore();
  const queryClient = useQueryClient();

  const [txHash, setTxHash] = useState('');
  const [results, setResults] = useState<ReconcileResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleReconcile = async () => {
    if (!txHash.trim() || !token || !publicKey) return;
    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const matches = await reconcilePayment(token, txHash.trim(), publicKey);
      setResults(matches);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Reconciliation failed. Make sure the transaction has been verified first.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="card space-y-4">
        <div className="flex items-center gap-2">
          <ArrowRightLeft size={16} className="text-electric-400" />
          <h2 className="text-sm font-semibold text-white">Match Payment to Invoice</h2>
        </div>
        <p className="text-xs text-slate-400">
          Enter a confirmed Stellar transaction hash. The AI will suggest which pending invoice
          it matches, checking amount, asset, and recipient. The backend independently verifies
          every claim.
        </p>
        <div>
          <label className="label">Transaction Hash</label>
          <input
            className="input font-mono text-sm"
            placeholder="a1b2c3d4e5f6…"
            value={txHash}
            onChange={(e) => { setTxHash(e.target.value.trim()); setResults(null); }}
          />
        </div>
        <button
          onClick={handleReconcile}
          disabled={loading || !txHash.trim()}
          className="btn-primary text-sm flex items-center gap-2 disabled:opacity-50"
        >
          {loading ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Reconciling…
            </>
          ) : (
            'Find Matching Invoice'
          )}
        </button>
      </div>

      {error && (
        <div className="flex gap-3 bg-red-900/30 border border-red-800 rounded-xl p-4">
          <AlertTriangle size={15} className="text-red-400 flex-shrink-0" />
          <p className="text-sm text-red-300">{error}</p>
        </div>
      )}

      {results !== null && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-white">
            {results.length === 0
              ? 'No pending invoices to match against.'
              : `${results.length} candidate${results.length !== 1 ? 's' : ''} found`}
          </h3>

          {results.map((r) => {
            const cfg = STATUS_CONFIG[r.status];
            return (
              <div
                key={r.invoiceId}
                className={`card border ${cfg.border} space-y-3`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${cfg.bg} ${cfg.color} ${cfg.border}`}>
                      {cfg.label}
                    </span>
                    <span className="text-slate-400 text-xs ml-3">
                      {Math.round(r.confidence * 100)}% confidence
                    </span>
                  </div>
                  <Link
                    href={`/invoices/${r.invoiceId}`}
                    className="text-electric-400 hover:text-electric-300 text-xs flex items-center gap-1"
                  >
                    View Invoice <ExternalLink size={11} />
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  <div>
                    <span className="text-slate-500 text-xs">Invoice</span>
                    <p className="font-mono text-white">{r.invoiceNumber}</p>
                  </div>
                  <div>
                    <span className="text-slate-500 text-xs">Invoice Amount</span>
                    <p className="text-white">{parseFloat(r.invoiceAmount).toFixed(2)}</p>
                  </div>
                  <div>
                    <span className="text-slate-500 text-xs">Payment Amount</span>
                    <p className="text-white">{parseFloat(r.paymentAmount).toFixed(2)}</p>
                  </div>
                </div>

                {/* Check breakdown */}
                <div className="flex gap-4 text-xs">
                  {[
                    { label: 'Amount', ok: r.amountMatch },
                    { label: 'Asset',  ok: r.assetMatch },
                    { label: 'Recipient', ok: r.recipientMatch },
                  ].map(({ label, ok }) => (
                    <div key={label} className="flex items-center gap-1.5">
                      <CheckCircle
                        size={12}
                        className={ok ? 'text-green-400' : 'text-slate-600'}
                      />
                      <span className={ok ? 'text-slate-300' : 'text-slate-500'}>{label}</span>
                    </div>
                  ))}
                </div>

                {r.notes && r.notes !== 'All fields match' && (
                  <p className="text-xs text-slate-500 italic">{r.notes}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
