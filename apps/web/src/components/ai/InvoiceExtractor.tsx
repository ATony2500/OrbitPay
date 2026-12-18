'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { FileSearch, CheckCircle, AlertTriangle, ChevronRight } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { extractInvoice, type ExtractInvoiceResult } from '@/lib/api/ai';
import { createInvoice } from '@/lib/api/invoices';

const PLACEHOLDER = `Paste invoice text here. For example:

INVOICE #2026-042
Date: December 20, 2026
Due: January 5, 2027

Bill To: Acme Corp
Description: Website redesign — Phase 1

Amount Due: 500.00 USDC`;

export function InvoiceExtractor() {
  const { token } = useAuthStore();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [text, setText] = useState('');
  const [result, setResult] = useState<ExtractInvoiceResult | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Editable fields after extraction
  const [fields, setFields] = useState<Partial<ExtractInvoiceResult>>({});

  const handleExtract = async () => {
    if (!text.trim() || !token) return;
    setExtracting(true);
    setError(null);
    setResult(null);
    setSaved(false);

    try {
      const extracted = await extractInvoice(token, text);
      setResult(extracted);
      setFields({
        clientName: extracted.clientName ?? '',
        currency: extracted.currency ?? 'USDC',
        amount: extracted.amount ?? '',
        dueDate: extracted.dueDate ?? '',
        description: extracted.description ?? '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extraction failed');
    } finally {
      setExtracting(false);
    }
  };

  const handleSave = async () => {
    if (!fields.clientName || !fields.amount || !fields.dueDate || !token) {
      setError('Client name, amount, and due date are required');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const invoice = await createInvoice(token, {
        clientName: fields.clientName!,
        currency: (fields.currency ?? 'USDC') as any,
        amount: fields.amount!,
        dueDate: new Date(fields.dueDate!).toISOString(),
        description: fields.description,
      });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      setSaved(true);
      setTimeout(() => router.push(`/invoices/${invoice.id}`), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save invoice');
    } finally {
      setSaving(false);
    }
  };

  const confidenceColor =
    (result?.confidence ?? 0) >= 0.75
      ? 'text-green-400'
      : (result?.confidence ?? 0) >= 0.5
        ? 'text-yellow-400'
        : 'text-red-400';

  return (
    <div className="space-y-5">
      {/* Input panel */}
      <div className="card space-y-4">
        <div className="flex items-center gap-2">
          <FileSearch size={16} className="text-electric-400" />
          <h2 className="text-sm font-semibold text-white">Paste Invoice Text</h2>
        </div>
        <textarea
          className="input resize-none h-48 font-mono text-sm"
          placeholder={PLACEHOLDER}
          value={text}
          onChange={(e) => { setText(e.target.value); setResult(null); setSaved(false); }}
        />
        <div className="flex justify-between items-center">
          <p className="text-xs text-slate-500">
            The AI extracts fields — you review before saving.
          </p>
          <button
            onClick={handleExtract}
            disabled={extracting || !text.trim()}
            className="btn-primary text-sm flex items-center gap-2 disabled:opacity-50"
          >
            {extracting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Extracting…
              </>
            ) : (
              <>Extract Fields <ChevronRight size={14} /></>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex gap-3 bg-red-900/30 border border-red-800 rounded-xl p-4">
          <AlertTriangle size={15} className="text-red-400 flex-shrink-0" />
          <p className="text-sm text-red-300">{error}</p>
        </div>
      )}

      {saved && (
        <div className="flex gap-3 bg-green-900/30 border border-green-800 rounded-xl p-4">
          <CheckCircle size={15} className="text-green-400 flex-shrink-0" />
          <p className="text-sm text-green-300">Invoice saved! Redirecting…</p>
        </div>
      )}

      {/* Extracted fields — editable before saving */}
      {result && !saved && (
        <div className="card space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Review Extracted Fields</h2>
            <span className={`text-xs font-medium ${confidenceColor}`}>
              {Math.round((result.confidence ?? 0) * 100)}% confidence
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Client Name *</label>
              <input
                className="input"
                value={fields.clientName ?? ''}
                onChange={(e) => setFields((f) => ({ ...f, clientName: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Currency</label>
              <select
                className="input"
                value={fields.currency ?? 'USDC'}
                onChange={(e) => setFields((f) => ({ ...f, currency: e.target.value }))}
              >
                <option value="USDC">USDC</option>
                <option value="XLM">XLM</option>
                <option value="EURC">EURC</option>
              </select>
            </div>
            <div>
              <label className="label">Amount *</label>
              <input
                className="input"
                value={fields.amount ?? ''}
                onChange={(e) => setFields((f) => ({ ...f, amount: e.target.value }))}
                placeholder="500.00"
              />
            </div>
            <div>
              <label className="label">Due Date *</label>
              <input
                className="input"
                type="date"
                value={fields.dueDate?.split('T')[0] ?? ''}
                onChange={(e) => setFields((f) => ({ ...f, dueDate: e.target.value }))}
              />
            </div>
            <div className="col-span-2">
              <label className="label">Description</label>
              <input
                className="input"
                value={fields.description ?? ''}
                onChange={(e) => setFields((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2 border-t border-surface-border">
            <button
              onClick={() => { setResult(null); setFields({}); }}
              className="btn-secondary flex-1 text-sm"
            >
              Discard
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary flex-1 text-sm"
            >
              {saving ? 'Saving…' : 'Save as Invoice'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
