'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { createInvoice } from '@/lib/api/invoices';

interface LineItem { description: string; quantity: string; unitPrice: string }

export function CreateInvoiceForm() {
  const router = useRouter();
  const { token } = useAuthStore();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    clientName: '',
    clientEmail: '',
    currency: 'USDC' as 'USDC' | 'XLM' | 'EURC',
    amount: '',
    dueDate: '',
    description: '',
  });
  const [items, setItems] = useState<LineItem[]>([]);
  const [useLineItems, setUseLineItems] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addItem = () => setItems((prev) => [...prev, { description: '', quantity: '1', unitPrice: '' }]);
  const removeItem = (i: number) => setItems((prev) => prev.filter((_, idx) => idx !== i));
  const updateItem = (i: number, field: keyof LineItem, value: string) =>
    setItems((prev) => prev.map((item, idx) => (idx === i ? { ...item, [field]: value } : item)));

  const lineItemsTotal = items.reduce(
    (sum, item) => sum + (parseFloat(item.quantity) || 0) * (parseFloat(item.unitPrice) || 0),
    0,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const amount = useLineItems ? lineItemsTotal.toFixed(7) : form.amount;
      const invoice = await createInvoice(token!, {
        ...form,
        amount,
        items: useLineItems
          ? items.map((item) => ({
              description: item.description,
              quantity: parseFloat(item.quantity),
              unitPrice: item.unitPrice,
            }))
          : undefined,
      });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      router.push(`/invoices/${invoice.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create invoice');
      setSubmitting(false);
    }
  };

  const minDate = new Date().toISOString().split('T')[0];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/invoices" className="text-slate-400 hover:text-white transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white">New Invoice</h1>
          <p className="text-slate-400 text-sm mt-1">Create a payment request</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Client details */}
        <div className="card space-y-4">
          <h2 className="text-sm font-semibold text-white">Client Details</h2>
          <div>
            <label className="label">Client Name *</label>
            <input
              className="input"
              required
              placeholder="Acme Corp"
              value={form.clientName}
              onChange={(e) => setForm((f) => ({ ...f, clientName: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Client Email</label>
            <input
              className="input"
              type="email"
              placeholder="client@example.com"
              value={form.clientEmail}
              onChange={(e) => setForm((f) => ({ ...f, clientEmail: e.target.value }))}
            />
          </div>
        </div>

        {/* Payment details */}
        <div className="card space-y-4">
          <h2 className="text-sm font-semibold text-white">Payment Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Currency *</label>
              <select
                className="input"
                value={form.currency}
                onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value as any }))}
              >
                <option value="USDC">USDC</option>
                <option value="XLM">XLM</option>
                <option value="EURC">EURC</option>
              </select>
            </div>
            <div>
              <label className="label">Due Date *</label>
              <input
                className="input"
                type="date"
                required
                min={minDate}
                value={form.dueDate}
                onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="useLineItems"
              checked={useLineItems}
              onChange={(e) => setUseLineItems(e.target.checked)}
              className="w-4 h-4 rounded"
            />
            <label htmlFor="useLineItems" className="text-sm text-slate-300 cursor-pointer">
              Use line items (auto-calculates total)
            </label>
          </div>

          {!useLineItems ? (
            <div>
              <label className="label">Amount *</label>
              <div className="relative">
                <input
                  className="input pr-16"
                  required
                  placeholder="500.00"
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                  {form.currency}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-start">
                  <div className="col-span-5">
                    <input
                      className="input text-sm"
                      placeholder="Description"
                      value={item.description}
                      onChange={(e) => updateItem(i, 'description', e.target.value)}
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      className="input text-sm"
                      placeholder="Qty"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={item.quantity}
                      onChange={(e) => updateItem(i, 'quantity', e.target.value)}
                    />
                  </div>
                  <div className="col-span-4">
                    <input
                      className="input text-sm"
                      placeholder="Unit price"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(i, 'unitPrice', e.target.value)}
                    />
                  </div>
                  <div className="col-span-1 flex items-center justify-center pt-3">
                    <button
                      type="button"
                      onClick={() => removeItem(i)}
                      className="text-slate-500 hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={addItem}
                className="btn-secondary text-sm flex items-center gap-2"
              >
                <Plus size={14} /> Add Item
              </button>
              {items.length > 0 && (
                <div className="flex justify-between text-sm pt-2 border-t border-surface-border">
                  <span className="text-slate-400">Total</span>
                  <span className="font-bold text-white">
                    {lineItemsTotal.toFixed(2)} {form.currency}
                  </span>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="label">Description</label>
            <textarea
              className="input resize-none h-20"
              placeholder="Project description, services rendered…"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
        </div>

        {error && (
          <div className="bg-red-900/30 border border-red-800 rounded-xl px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <Link href="/invoices" className="btn-secondary flex-1 text-center">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary flex-1"
          >
            {submitting ? 'Creating…' : 'Create Invoice'}
          </button>
        </div>
      </form>
    </div>
  );
}
