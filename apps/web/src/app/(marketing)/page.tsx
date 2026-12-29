import Link from 'next/link';
import { OrbitPayLogo } from '@/components/ui/OrbitPayLogo';

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-orbit-gradient flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-5 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <OrbitPayLogo size={36} />
          <span className="text-xl font-bold text-white tracking-tight">OrbitPay</span>
        </div>
        <div className="flex gap-3">
          <Link href="/auth/connect" className="btn-secondary text-sm">
            Connect Wallet
          </Link>
          <Link href="/dashboard" className="btn-electric text-sm">
            Dashboard
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-24">
        <div className="inline-flex items-center gap-2 bg-navy-900/60 border border-navy-700 rounded-full px-4 py-1.5 text-sm text-electric-400 mb-8">
          <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
          Built on Stellar · Stellar Hacks: Full Orbit
        </div>

        <h1 className="text-5xl md:text-7xl font-extrabold text-white leading-tight mb-6 max-w-4xl">
          Intelligent Global{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-electric-400 to-violet-400">
            Payments
          </span>{' '}
          for African Businesses
        </h1>

        <p className="text-lg md:text-xl text-slate-400 max-w-2xl mb-10 leading-relaxed">
          Receive international payments in USDC, generate instant payment links, automate invoice
          reconciliation with AI, and settle freelance agreements through Soroban smart contracts.
        </p>

        <div className="flex flex-col sm:flex-row gap-4">
          <Link href="/auth/connect" className="btn-electric px-8 py-3.5 text-base">
            Connect Wallet — It&apos;s Free
          </Link>
          <Link href="/dashboard" className="btn-secondary px-8 py-3.5 text-base">
            View Demo Dashboard
          </Link>
        </div>

        {/* Feature pills */}
        <div className="flex flex-wrap justify-center gap-3 mt-16">
          {[
            '⚡ Real Stellar Transactions',
            '🔒 Soroban Escrow',
            '🤖 AI Reconciliation',
            '📄 Smart Invoicing',
            '🌍 African-first Design',
            '📱 Web & Mobile',
          ].map((f) => (
            <span
              key={f}
              className="bg-surface-card border border-surface-border text-slate-300 text-sm px-4 py-2 rounded-full"
            >
              {f}
            </span>
          ))}
        </div>
      </section>

      {/* Stats bar */}
      <section className="border-t border-surface-border py-10">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 px-6 text-center">
          {[
            { label: 'Network', value: 'Stellar' },
            { label: 'Settlement', value: '3–5 sec' },
            { label: 'Fee per TX', value: '< $0.001' },
            { label: 'Smart Contracts', value: 'Soroban' },
          ].map((s) => (
            <div key={s.label}>
              <div className="text-2xl font-bold text-white">{s.value}</div>
              <div className="text-sm text-slate-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
