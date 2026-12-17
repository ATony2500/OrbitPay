import { DashboardStats } from '@/components/dashboard/DashboardStats';
import { RecentTransactions } from '@/components/dashboard/RecentTransactions';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { WalletCard } from '@/components/dashboard/WalletCard';

export default function DashboardPage() {
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Overview</h1>
        <p className="text-slate-400 text-sm mt-1">Your OrbitPay financial snapshot</p>
      </div>

      {/* Stats */}
      <DashboardStats />

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <RecentTransactions />
        </div>
        <div className="space-y-6">
          <WalletCard />
          <QuickActions />
        </div>
      </div>
    </div>
  );
}
