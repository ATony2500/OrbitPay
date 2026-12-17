'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Trash2, Lock, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { StrKey } from '@stellar/stellar-sdk';
import { useAuthStore } from '@/store/authStore';
import { createEscrow } from '@/lib/api/escrow';

interface MilestoneInput { description: string; amount: string }

export function CreateEscrowForm() {
  const router = useRouter();
  const { token } = useAuthStore();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    payeePublicKey: '',
    assetCode: 'USDC' as 'USDC' | 'XLM' | 'EURC',
    description: '',
  });
  const [milestones, setMilestones] = useState<MilestoneInput[]>([
    { description: '', amount: '' },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addMilestone = () =>
    setMilestones((prev) => [...prev, { description: '', amount: '' }]);
  const removeMilestone = (i: number) =>
    setMilestones((prev) => prev.filter((_, idx) => idx !== i));
  const updateMilestone = (i: number, field: keyof MilestoneInput, value: string) =>
    setMilestones((prev) =>
      prev.map((m, idx) => (idx === i ? { ...m, [field]: value } : m)),
    );

  const total = milestones.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!StrKey.isValidEd25519PublicKey(form.payeePublicKey)) {
      setError('Invalid Stellar address for payee');
      return;
    }
    for (const m of milestones) {
      if (!m.description.trim()) { setError('All milestones need a description'); return; }
      if (!parseFloat(m.amount) || parseFloat(m.amount) <= 0) {
        setError('All milestone amounts must be positive'); return;
      }
    }

    setSubmitting(true);
    try {
      const result = await createEscrow(token!, {
        payeePublicKey: form.payeePublicKey,
        assetCode: form.assetCode,
        description: form.description || undefined,
        milestones,
      });
      queryClient.invalidateQueries({ queryKey: ['escrows'] });
      router.push(`/escrow/${result.escrowId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create escrow');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/escrow" className="text-slate-400 hover:text-white transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white">New Escrow Agreement</h1>
          <p className="text-slate-400 text-sm mt-1">Milestone-based Soroban smart contract</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Parties */}
        <div className="card space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Lock size={15} className="text-violet-400" /> Agreement Parties
          </h2>
          <div>
            <label className="label">Payee Stellar Address (Freelancer) *</label>
            <input
              className={`input font-mono text-sm ${
                form.payeePublicKey && !StrKey.isValidEd25519PublicKey(form.payeePublicKey)
                  ? 'border-red-700'
                  : ''
              }`}
              placeholder="GXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
              value={form.payeePublicKey}
              onChange={(e) => setForm((f) => ({ ...f, payeePublicKey: e.target.value.trim() }))}
              required
            />
            {form.payeePublicKey && !StrKey.isValidEd25519PublicKey(form.payeePublicKey) && (
              <p className="text-xs text-red-400 mt-1">Invalid Stellar address</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Payment Asset</label>
              <select
                className="input"
                value={form.assetCode}
                onChange={(e) => setForm((f) => ({ ...f, assetCode: e.target.value as any }))}
              >
                <option value="USDC">USDC</option>
                <option value="XLM">XLM</option>
                <option value="EURC">EURC</option>
              </select>
            </div>
            <div>
              <label className="label">Description</label>
              <input
                className="input"
                placeholder="Website redesign project"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
          </div>
        </div>

        {/* Milestones */}
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Milestones</h2>
            <span className="text-xs text-slate-500">
              Total: {total.toFixed(2)} {form.assetCode}
            </span>
          </div>

          {milestones.map((m, i) => (
            <div key={i} className="bg-surface-DEFAULT rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                  Milestone {i + 1}
                </span>
                {milestones.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeMilestone(i)}
                    className="text-slate-500 hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <input
                    className="input text-sm"
                    placeholder="Milestone description"
                    value={m.description}
                    onChange={(e) => updateMilestone(i, 'description', e.target.value)}
                    required
                  />
                </div>
                <div className="relative">
                  <input
                    className="input text-sm pr-14"
                    placeholder="Amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={m.amount}
                    onChange={(e) => updateMilestone(i, 'amount', e.target.value)}
                    required
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                    {form.assetCode}
                  </span>
                </div>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addMilestone}
            className="btn-secondary text-sm flex items-center gap-2 w-full justify-center"
          >
            <Plus size={14} /> Add Milestone
          </button>
        </div>

        {/* How it works */}
        <div className="bg-violet-900/20 border border-violet-800/50 rounded-xl p-4 space-y-2">
          <p className="text-xs font-medium text-violet-300">How Soroban Escrow Works</p>
          {[
            'You (payer) fund the escrow — funds lock in the smart contract',
            'The freelancer completes each milestone',
            'You approve each milestone on-chain',
            'The freelancer claims released funds',
            "No third party — the contract enforces the rules",
          ].map((s, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className="text-xs text-violet-400 font-mono">{i + 1}.</span>
              <span className="text-xs text-slate-400">{s}</span>
            </div>
          ))}
        </div>

        {error && (
          <div className="flex gap-3 bg-red-900/30 border border-red-800 rounded-xl p-4">
            <AlertTriangle size={15} className="text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-300">{error}</p>
          </div>
        )}

        <div className="flex gap-3">
          <Link href="/escrow" className="btn-secondary flex-1 text-center">
            Cancel
          </Link>
          <button type="submit" disabled={submitting} className="btn-primary flex-1">
            {submitting ? 'Creating…' : 'Create Escrow Agreement'}
          </button>
        </div>
      </form>
    </div>
  );
}
