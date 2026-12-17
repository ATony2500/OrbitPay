'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { Plus, FileText, ExternalLink, XCircle } from 'lucide-react';
import { clsx } from 'clsx';
import { useAuthStore } from '@/store/authStore';
import { getInvoices, cancelInvoice, type Invoice } from '@/lib/api/invoices';

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'badge-pending',
  PAID: 'badge-success',
  OVERDUE: 'badge-failed',
  CANCELLED: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-400 border border-slate-700',
  DRAFT: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-400 border border-slate-700',
};

export function InvoiceList() {
  const { token } = useAuthStore();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['invoices', statusFilter],
    queryFn: () => getInvoices(token!, { status: statusFilter || undefined }),
    enabled: !!token,
  });

  const handleCancel = async (id: string) => {
    if (!confirm('Cancel this invoice?')) return;
    await cancelInvoice(token!, id);
    queryClient.invalidateQueries({ queryKey: ['invoices'] });
  };

  const FILTERS = [
    { label: 'All', value: '' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'Paid', value: 'PAID' },
    { label: 'Overdue', value: 'OVERDUE' },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Invoices</h1>
          <p className="text-slate-400 text-sm mt-1">Create and track payment requests</p>
        </div>
        <Link href="/invoices/new" className="btn-primary flex items-center gap-2">
          <Plus size={16} />
          New Invoice
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setStatusFilter(f.value)}
            className={clsx(
              'px-4 py-1.5 rounded-full text-sm font-medium transition-colors',
              statusFilter === f.value
                ? 'bg-navy-600 text-white'
                : 'bg-surface-card text-slate-400 hover:text-white border border-surface-border',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-border">
                {['Invoice', 'Client', 'Amount', 'Due', 'Status', ''].map((h) => (
                  <th
                    key={h}
                    className="text-left text-xs font-medium text-slate-500 uppercase tracking-wide px-6 py-4"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-6 py-4">
                        <div className="h-4 bg-surface-border rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : !data?.items.length ? (
                <tr>
                  <td colSpan={6} className="text-center py-16">
                    <FileText size={40} className="mx-auto text-slate-700 mb-3" />
                    <p className="text-slate-400 text-sm font-medium">No invoices yet</p>
                    <p className="text-slate-500 text-xs mt-1">
                      Create your first invoice to start receiving payments
                    </p>
                    <Link href="/invoices/new" className="btn-primary text-sm mt-4 inline-block">
                      Create Invoice
                    </Link>
                  </td>
                </tr>
              ) : (
                data.items.map((inv) => (
                  <tr
                    key={inv.id}
                    className="border-b border-surface-border last:border-0 hover:bg-surface-card/50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <Link
                        href={`/invoices/${inv.id}`}
                        className="font-mono text-sm text-electric-400 hover:text-electric-300"
                      >
                        {inv.invoiceNumber}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-slate-200">{inv.clientName}</td>
                    <td className="px-6 py-4 font-semibold text-white">
                      {parseFloat(inv.amount).toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{' '}
                      <span className="text-slate-400 font-normal">{inv.currency}</span>
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-xs">
                      {new Date(inv.dueDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={STATUS_COLORS[inv.status] ?? 'badge-pending'}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/invoices/${inv.id}`}
                          className="text-slate-500 hover:text-white transition-colors"
                          title="View"
                        >
                          <ExternalLink size={14} />
                        </Link>
                        {inv.status !== 'PAID' && inv.status !== 'CANCELLED' && (
                          <button
                            onClick={() => handleCancel(inv.id)}
                            className="text-slate-500 hover:text-red-400 transition-colors"
                            title="Cancel"
                          >
                            <XCircle size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {data && data.total > 0 && (
        <p className="text-xs text-slate-500 text-center">
          Showing {data.items.length} of {data.total} invoices
        </p>
      )}
    </div>
  );
}
