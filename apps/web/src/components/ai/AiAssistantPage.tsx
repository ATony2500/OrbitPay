'use client';

import { useState } from 'react';
import { Bot, FileSearch, ArrowRightLeft } from 'lucide-react';
import { clsx } from 'clsx';
import { ChatAssistant } from './ChatAssistant';
import { InvoiceExtractor } from './InvoiceExtractor';
import { ReconciliationPanel } from './ReconciliationPanel';

type Tab = 'chat' | 'extract' | 'reconcile';

const TABS: { id: Tab; icon: typeof Bot; label: string; desc: string }[] = [
  { id: 'chat', icon: Bot, label: 'Assistant', desc: 'Ask about your payments' },
  { id: 'extract', icon: FileSearch, label: 'Extract Invoice', desc: 'Parse invoice text' },
  { id: 'reconcile', icon: ArrowRightLeft, label: 'Reconcile', desc: 'Match payments to invoices' },
];

export function AiAssistantPage() {
  const [activeTab, setActiveTab] = useState<Tab>('chat');

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">AI Assistant</h1>
        <p className="text-slate-400 text-sm mt-1">
          Invoice extraction, payment reconciliation and financial summaries
        </p>
      </div>

      {/* AI safety notice */}
      <div className="flex gap-3 bg-violet-900/20 border border-violet-800/50 rounded-xl p-4">
        <Bot size={16} className="text-violet-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-slate-400">
          The AI assistant reads your payment data to answer questions and suggest matches. It
          never signs transactions or accesses wallet keys. Every financial action requires your
          explicit approval.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface-card border border-surface-border rounded-xl p-1">
        {TABS.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={clsx(
              'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors',
              activeTab === id
                ? 'bg-navy-700 text-white'
                : 'text-slate-400 hover:text-white',
            )}
          >
            <Icon size={15} />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {/* Panel */}
      <div>
        {activeTab === 'chat' && <ChatAssistant />}
        {activeTab === 'extract' && <InvoiceExtractor />}
        {activeTab === 'reconcile' && <ReconciliationPanel />}
      </div>
    </div>
  );
}
