'use client';

import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, Copy, ExternalLink, QrCode } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { getInvoice } from '@/lib/api/invoices';
import { clsx } from 'clsx';

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'badge-pending',
  PAID: 'badge-success',
  OVERDUE: 'badge-failed',
  CANCELLED: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-400 border border-slate-700',
};

export function InvoiceDetail({ id }: { id: string }) {
  const { token } = useAuthStore();
  const qrRef = useRef<HTMLCanvasElement>(null);

  const { data: invoice, isLoading } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => getInvoice(token!, id),
    enabled: !!token,
  });

  // Generate QR code from payment link
  useEffect(() => {
    if (!invoice?.paymentLink || !qrRef.current) return;
    import('qrcode').then(({ toCanvas }) => {
      toCanvas(qrRef.current!, invoice.paymentLink!, {
        width: 200,
        color: { dark: '#f1f5f9', light: '#1e293b' },
      });
    });
  }, [invoice?.paymentLink]);

  const copyLink = () => {
    if (invoice?.paymentLink) navigator.clipboard.writeText(invoice.paymentLink);
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="card h-32 animate-pulse" />
        ))}
      </div>
    );
  }

  if (!invoice) return <div className="text-slate-400 p-8">Invoice not found.</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/invoices" className="text-slate-400 hover:text-white transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white font-mono">{invoice.invoiceNumber}</h1>
            <p className="text-slate-400 text-sm mt-1">
              Created {new Date(invoice.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <span className={STATUS_COLORS[invoice.status] ?? 'badge-pending'}>{invoice.status}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main invoice details */}
        <div className="md:col-span-2 space-y-4">
          {/* Client and amount */}
          <div className="card">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs text-slate-500 mb-1">Bill To</p>
                <p className="text-white font-semibold">{invoice.clientName}</p>
                {invoice.clientEmail && (
                  <p className="text-slate-400 text-sm">{invoice.clientEmail}</p>
                )}
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Amount Due</p>
                <p className="text-2xl font-bold text-white">
                  {parseFloat(invoice.amount).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                  })}
                </p>
                <p className="text-slate-400 text-sm">{invoice.currency}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Due Date</p>
                <p className="text-white">{new Date(invoice.dueDate).toLocaleDateString()}</p>
              </div>
              {invoice.description && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-500 mb-1">Description</p>
                  <p className="text-slate-300 text-sm">{invoice.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* Line items */}
          {invoice.items.length > 0 && (
            <div className="card overflow-hidden p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-surface-border">
                    {['Description', 'Qty', 'Unit Price', 'Total'].map((h) => (
                      <th
                        key={h}
                        className="text-left text-xs font-medium text-slate-500 uppercase tracking-wide px-6 py-3"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item) => (
                    <tr key={item.id} className="border-b border-surface-border last:border-0">
                      <td className="px-6 py-3 text-slate-200">{item.description}</td>
                      <td className="px-6 py-3 text-slate-400">{item.quantity}</td>
                      <td className="px-6 py-3 text-slate-400">{item.unitPrice}</td>
                      <td className="px-6 py-3 font-semibold text-white">{item.total}</td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={3} className="px-6 py-3 text-right text-slate-400 font-medium">
                      Total
                    </td>
                    <td className="px-6 py-3 font-bold text-white">
                      {parseFloat(invoice.amount).toFixed(2)} {invoice.currency}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Pay button — links to payment flow */}
          {invoice.status === 'PENDING' && (
            <Link href={`/payments/pay/${invoice.id}`} className="btn-electric w-full block text-center py-3">
              Pay This Invoice
            </Link>
          )}
        </div>

        {/* QR code and payment link */}
        <div className="space-y-4">
          {invoice.paymentLink && (
            <div className="card text-center">
              <div className="flex items-center gap-2 mb-4">
                <QrCode size={16} className="text-slate-400" />
                <span className="text-sm font-medium text-white">Payment Link</span>
              </div>
              <canvas
                ref={qrRef}
                className="rounded-xl mx-auto mb-4"
                style={{ imageRendering: 'pixelated' }}
              />
              <div className="bg-surface-DEFAULT rounded-xl p-3 text-left mb-3">
                <p className="text-xs font-mono text-slate-400 break-all leading-relaxed">
                  {invoice.paymentLink}
                </p>
              </div>
              <div className="flex gap-2">
                <button onClick={copyLink} className="btn-secondary flex-1 flex items-center justify-center gap-2 text-sm">
                  <Copy size={13} /> Copy Link
                </button>
                <a
                  href={invoice.paymentLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary flex items-center justify-center gap-2 text-sm px-3"
                >
                  <ExternalLink size={13} />
                </a>
              </div>
            </div>
          )}

          {/* Quick stats */}
          <div className="card space-y-3">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Details</p>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Invoice #</span>
              <span className="font-mono text-white text-xs">{invoice.invoiceNumber}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Currency</span>
              <span className="text-white">{invoice.currency}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Network</span>
              <span className="text-white">Stellar Testnet</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
