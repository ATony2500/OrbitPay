'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { OrbitPayLogo } from '@/components/ui/OrbitPayLogo';
import {
  LayoutDashboard,
  Wallet,
  ArrowRightLeft,
  FileText,
  Lock,
  Bot,
  List,
  Settings,
} from 'lucide-react';
import { clsx } from 'clsx';

const NAV_ITEMS = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
  { href: '/wallet', icon: Wallet, label: 'Wallet' },
  { href: '/payments', icon: ArrowRightLeft, label: 'Payments' },
  { href: '/invoices', icon: FileText, label: 'Invoices' },
  { href: '/escrow', icon: Lock, label: 'Escrow' },
  { href: '/ai', icon: Bot, label: 'AI Assistant' },
  { href: '/transactions', icon: List, label: 'Transactions' },
  { href: '/settings', icon: Settings, label: 'Settings' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-surface-card border-r border-surface-border flex flex-col">
      {/* Logo */}
      <div className="flex items-center gap-2 px-6 py-5 border-b border-surface-border">
        <OrbitPayLogo size={32} />
        <span className="text-lg font-bold text-white tracking-tight">OrbitPay</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3">
        <ul className="space-y-0.5">
          {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={clsx(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150',
                    active
                      ? 'bg-navy-700/50 text-white border border-navy-600/50'
                      : 'text-slate-400 hover:text-white hover:bg-surface-border',
                  )}
                >
                  <Icon size={18} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Network badge */}
      <div className="px-4 py-4 border-t border-surface-border">
        <div className="flex items-center gap-2 bg-surface rounded-xl px-3 py-2">
          <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
          <span className="text-xs text-slate-400">Stellar Testnet</span>
        </div>
      </div>
    </aside>
  );
}
