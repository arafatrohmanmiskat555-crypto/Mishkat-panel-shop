import { useMemo } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Layers,
  Loader2,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  type Category,
  type DurationTemplate,
  type FundRequestRecord,
  type OrderRecord,
  type Panel,
  type PaymentMethod,
  type StorefrontSettings,
  type UserProfile,
} from '../../types';
import { formatBDT, toDate } from '../../utils/format';

interface Props {
  settings: StorefrontSettings;
  panels: Panel[];
  categories: Category[];
  durations: DurationTemplate[];
  paymentMethods: PaymentMethod[];
  orders: OrderRecord[];
  fundRequests: FundRequestRecord[];
  users: UserProfile[];
  initializing: boolean;
  onInitializeStarter: () => void;
  onToggleAutoDeliver: (next: boolean) => void;
  onSwitchTab: (tab: string) => void;
}

export function AdminOverviewTab({
  settings,
  panels,
  categories,
  durations,
  paymentMethods,
  orders,
  fundRequests,
  users,
  initializing,
  onInitializeStarter,
  onToggleAutoDeliver,
  onSwitchTab,
}: Props) {
  const completedOrders = orders.filter((o) => o.status === 'completed');
  const totalRevenue = completedOrders.reduce((s, o) => s + Number(o.price || 0), 0);
  const pendingOrders = orders.filter(
    (o) => o.status === 'processing' || o.status === 'pending' || o.status === 'out_of_stock',
  ).length;
  const pendingFunds = fundRequests.filter((f) => f.status === 'pending');
  const pendingFundsTotal = pendingFunds.reduce((s, f) => s + Number(f.amount || 0), 0);
  const totalAvailableStock = panels.reduce((s, p) => s + Number(p.totalAvailableStock || 0), 0);
  const totalSoldStock = panels.reduce((s, p) => s + Number(p.totalSoldStock || 0), 0);

  const needsStarterSetup =
    categories.length === 0 || durations.length === 0 || paymentMethods.length === 0;

  const chartData = useMemo(() => {
    const days: { label: string; key: string; revenue: number; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const label = d.toLocaleDateString('en-GB', { weekday: 'short' });
      days.push({ label, key, revenue: 0, count: 0 });
    }
    const map = new Map(days.map((d) => [d.key, d]));
    completedOrders.forEach((o) => {
      const dt = toDate(o.createdAt);
      if (!dt) return;
      const key = `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
      const bucket = map.get(key);
      if (bucket) {
        bucket.revenue += Number(o.price || 0);
        bucket.count += 1;
      }
    });
    const maxRev = Math.max(100, ...days.map((d) => d.revenue));
    return { days, maxRev };
  }, [completedOrders]);

  return (
    <div className="space-y-5">
      {needsStarterSetup && (
        <div className="rounded-2xl bg-[#0F172A] text-white p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sparkles className="w-6 h-6 text-[#E50914] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-xl font-bold uppercase tracking-wide text-white">
                Initialize Store Basics
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
                Add the 7 default Categories (Android, iPhone, Root, Non-Root, Premium, License
                Key, Digital Services), 11 Hourly/Daily Durations, and bKash/Nagad/Rocket/Upay
                gateways in one click. No fixed panels will be added.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={initializing}
            onClick={onInitializeStarter}
            className="min-h-[46px] px-5 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
          >
            {initializing && <Loader2 className="w-4 h-4 animate-spin" />}
            Setup Defaults
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          { label: 'Total Sales', value: formatBDT(totalRevenue), icon: TrendingUp, color: 'text-emerald-600', tab: 'orders' },
          { label: 'Orders Queue', value: String(pendingOrders), icon: CheckCircle2, color: 'text-sky-600', tab: 'orders' },
          { label: 'Pending Funds', value: `${pendingFunds.length} (${formatBDT(pendingFundsTotal)})`, icon: Wallet, color: 'text-amber-600', tab: 'funds' },
          { label: 'Available Keys', value: String(totalAvailableStock), icon: KeyRound, color: 'text-emerald-600', tab: 'keys' },
          { label: 'Keys Sold', value: String(totalSoldStock), icon: Layers, color: 'text-[#0F172A]', tab: 'keys' },
          { label: 'Customers', value: String(users.length), icon: Users, color: 'text-[#0F172A]', tab: 'customers' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.label}
              type="button"
              onClick={() => onSwitchTab(stat.tab)}
              className="text-left rounded-2xl bg-white border border-slate-200 hover:border-[#E50914]/50 shadow-sm p-4 transition-colors cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500">{stat.label}</span>
                <Icon className="w-4 h-4 text-slate-400" />
              </div>
              <div className={`font-mono text-lg font-bold tabular-nums leading-tight truncate ${stat.color}`}>
                {stat.value}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-4">
          <div>
            <h3 className="text-xl font-bold uppercase tracking-wide text-[#0F172A]">
              7-Day Sales Report
            </h3>
            <p className="text-xs text-slate-500 tabular-nums">
              {completedOrders.length} completed orders totaling {formatBDT(totalRevenue)}
            </p>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4">
            {chartData.days.map((d) => {
              const pct = Math.max(4, Math.round((d.revenue / chartData.maxRev) * 100));
              return (
                <div key={d.key} className="flex flex-col items-center gap-2 h-full justify-end">
                  <div className="text-[10px] font-mono font-semibold text-slate-500 tabular-nums">
                    {d.revenue > 0 ? formatBDT(d.revenue) : '0'}
                  </div>
                  <div className="w-full max-w-[44px] h-28 flex items-end bg-slate-100 rounded-lg overflow-hidden p-0.5">
                    <div
                      className={`w-full rounded-md transition-all duration-300 ${
                        d.revenue > 0 ? 'bg-[#E50914]' : 'bg-slate-300'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[11px] font-semibold text-slate-600">{d.label}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <h3 className="text-xl font-bold uppercase tracking-wide text-[#0F172A]">
              Auto-Key Delivery
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              When enabled and your Admin Dashboard tab is open, incoming paid orders are fulfilled
              atomically with the next available license key and delivered straight to the
              customer&apos;s My Keys vault.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onToggleAutoDeliver(!(settings.autoDeliverEnabled !== false))}
            className={`w-full min-h-[48px] px-4 rounded-xl border text-sm font-bold transition-colors cursor-pointer flex items-center justify-between ${
              settings.autoDeliverEnabled !== false
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'bg-slate-100 border-slate-300 text-slate-600'
            }`}
          >
            <span>Auto-Deliver Incoming Orders</span>
            <span className="font-mono text-xs uppercase">
              {settings.autoDeliverEnabled !== false ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
