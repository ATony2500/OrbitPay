'use client';

import { useState } from 'react';
import { ArrowLeft, CheckCircle, ExternalLink, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { StrKey } from '@stellar/stellar-sdk';
import { usePayment } from '@/hooks/usePayment';

const STEP_LABELS: Record<string, string> = {
  preparing: 'Building transaction…',
  signing: 'Approve in Freighter…',
  submitting: 'Broadcasting to Stellar…',
  verifying: 'Verifying on-chain…',
};

export function SendPaymentForm() {
  const { execute, reset, step, error, txHash, explorerUrl, isLoading } = usePayment();

  const [form, setForm] = useState({
    recipientPublicKey: '',
    amount: '',
    assetCode: 'USDC' as 'USDC' | 'XLM' | 'EURC',
    memo: '',
  });
  const [validationError, setValidationError] = useState<string | null>(null);

  const validateAddress = (key: string) => {
    if (!key) return true; // empty is fine until submit
    return StrKey.isValidEd25519PublicKey(key);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!validateAddress(form.recipientPublicKey)) {
      setValidationError('Invalid Stellar address. It must be a 56-character G… key.');
      return;
    }
    if (!parseFloat(form.amount) || parseFloat(form.amount) <= 0) {
      setValidationError('Amount must be greater than zero.');
      return;
    }

    await execute({
      recipientPublicKey: form.recipientPublicKey,
      amount: form.amount,
      assetCode: form.assetCode,
      memo: form.memo || undefined,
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
            <h2 className="text-xl font-bold text-white">Payment Confirmed</h2>
            <p className="text-slate-400 text-sm mt-1">
              Your payment was verified on Stellar Testnet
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
                <ExternalLink size={14} /> View on Explorer
              </a>
            )}
            <button onClick={reset} className="btn-primary flex-1 text-sm">
              Send Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/payments" className="text-slate-400 hover:text-white transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white">Send Payment</h1>
          <p className="text-slate-400 text-sm mt-1">Send USDC or XLM on Stellar</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-5">
        {/* Progress indicator */}
        {isLoading && (
          <div className="flex items-center gap-3 bg-navy-900/50 border border-navy-700 rounded-xl p-4">
            <div className="w-4 h-4 border-2 border-electric-400 border-t-transparent rounded-full animate-spin flex-shrink-0" />
            <p className="text-sm text-slate-300">{STEP_LABELS[step] ?? 'Processing…'}</p>
          </div>
        )}

        {/* Error */}
        {(error || validationError) && (
          <div className="flex gap-3 bg-red-900/30 border border-red-800 rounded-xl p-4">
            <AlertTriangle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-300">{validationError ?? error}</p>
          </div>
        )}

        <div>
          <label className="label">Recipient Stellar Address *</label>
          <input
            className={`input font-mono text-sm ${
              form.recipientPublicKey && !validateAddress(form.recipientPublicKey)
                ? 'border-red-700 focus:ring-red-600'
                : ''
            }`}
            placeholder="GXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
            value={form.recipientPublicKey}
            onChange={(e) => setForm((f) => ({ ...f, recipientPublicKey: e.target.value.trim() }))}
            required
          />
          {form.recipientPublicKey && !validateAddress(form.recipientPublicKey) && (
            <p className="text-xs text-red-400 mt-1">Invalid Stellar address</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Amount *</label>
            <input
              className="input"
              placeholder="100.00"
              type="number"
              step="0.0000001"
              min="0.0000001"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="label">Asset *</label>
            <select
              className="input"
              value={form.assetCode}
              onChange={(e) => setForm((f) => ({ ...f, assetCode: e.target.value as any }))}
            >
              <option value="USDC">USDC</option>
              <option value="XLM">XLM (Native)</option>
              <option value="EURC">EURC</option>
            </select>
          </div>
        </div>

        <div>
          <label className="label">Memo (optional)</label>
          <input
            className="input"
            placeholder="Invoice reference, project name…"
            maxLength={28}
            value={form.memo}
            onChange={(e) => setForm((f) => ({ ...f, memo: e.target.value }))}
          />
          <p className="text-xs text-slate-500 mt-1">{form.memo.length}/28 characters</p>
        </div>

        {/* Security reminder */}
        <div className="bg-navy-900/40 border border-navy-700 rounded-xl p-4 text-xs text-slate-400 space-y-1">
          <p className="font-medium text-slate-300">Before you send</p>
          <p>• Double-check the recipient address — Stellar transactions are irreversible.</p>
          <p>• You will be asked to approve this payment in Freighter.</p>
          <p>• This is Testnet — no real funds will be moved.</p>
        </div>

        <div className="flex gap-3">
          <Link href="/payments" className="btn-secondary flex-1 text-center">
            Cancel
          </Link>
          <button type="submit" disabled={isLoading} className="btn-electric flex-1">
            {isLoading ? 'Processing…' : 'Send Payment'}
          </button>
        </div>
      </form>
    </div>
  );
}
