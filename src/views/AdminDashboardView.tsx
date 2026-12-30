import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  KeyRound,
  Loader2,
  Package,
  RefreshCw,
  Settings,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { ACTIVE_DATABASE_ID, ACTIVE_PROJECT_ID } from '../firebase';
import {
  fetchAllFundRequestsForAdmin,
  fetchAllOrdersForAdmin,
  fetchAllUserKeysForAdmin,
  fetchAllUsersForAdmin,
  fetchAllWalletTransactionsForAdmin,
  initializeStarterStorefront,
  saveStorefrontSettings,
} from '../services/shopService';
import {
  type AnnouncementRecord,
  type Category,
  type DurationTemplate,
  type FundRequestRecord,
  type OrderRecord,
  type Panel,
  type PaymentMethod,
  type StorefrontSettings,
  type UserKeyRecord,
  type UserProfile,
  type WalletTransactionRecord,
} from '../types';
import { extractFriendlyError, formatBDT } from '../utils/format';
import { AdminPanelsTab } from './admin/AdminPanelsTab';
import { AdminCategoriesDurationsTab } from './admin/AdminCategoriesDurationsTab';
import { AdminKeysTab } from './admin/AdminKeysTab';
import { AdminOrdersFundsTab } from './admin/AdminOrdersFundsTab';
import { AdminCustomersBrandingTab } from './admin/AdminCustomersBrandingTab';

interface Props {
  adminUid: string;
  settings: StorefrontSettings;
  categories: Category[];
  durations: DurationTemplate[];
  panels: Panel[];
  paymentMethods: PaymentMethod[];
  announcements: AnnouncementRecord[];
  onBackToShop: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

type AdminMainTab = 'products' | 'orders' | 'keys' | 'payments' | 'customers' | 'shop';
type ProductSubTab = 'panels' | 'categories' | 'pricing';

const ADMIN_TABS: { id: AdminMainTab; label: string; icon: typeof Package }[] = [
  { id: 'products', label: 'Products', icon: Package },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'keys', label: 'Keys', icon: KeyRound },
  { id: 'payments', label: 'Payments', icon: Wallet },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'shop', label: 'Shop', icon: Settings },
];

export function AdminDashboardView({
  adminUid,
  settings,
  categories,
  durations,
  panels,
  paymentMethods,
  announcements,
  onBackToShop,
  onToast,
}: Props) {
  const [tab, setTab] = useState<AdminMainTab>('products');
  const [productSubTab, setProductSubTab] = useState<ProductSubTab>('panels');
  const [pricingPanelId, setPricingPanelId] = useState('');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [fundRequests, setFundRequests] = useState<FundRequestRecord[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [walletTransactions, setWalletTransactions] = useState<WalletTransactionRecord[]>([]);
  const [userKeys, setUserKeys] = useState<UserKeyRecord[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [initializing, setInitializing] = useState(false);

  const loadAdminRecords = useCallback(async () => {
    setRefreshing(true);
    setSyncError(null);
    try {
      const results = await Promise.allSettled([
        fetchAllOrdersForAdmin(),
        fetchAllFundRequestsForAdmin(),
        fetchAllUsersForAdmin(),
        fetchAllWalletTransactionsForAdmin(),
        fetchAllUserKeysForAdmin(),
      ]);

      const errors: string[] = [];
      if (results[0].status === 'fulfilled') setOrders(results[0].value);
      else errors.push(`Orders: ${extractFriendlyError(results[0].reason)}`);

      if (results[1].status === 'fulfilled') setFundRequests(results[1].value);
      else errors.push(`Funds: ${extractFriendlyError(results[1].reason)}`);

      if (results[2].status === 'fulfilled') setUsers(results[2].value);
      else errors.push(`Customers: ${extractFriendlyError(results[2].reason)}`);

      if (results[3].status === 'fulfilled') setWalletTransactions(results[3].value);
      else errors.push(`Transactions: ${extractFriendlyError(results[3].reason)}`);

      if (results[4].status === 'fulfilled') setUserKeys(results[4].value);
      else errors.push(`Keys: ${extractFriendlyError(results[4].reason)}`);

      if (errors.length > 0) {
        setSyncError(errors[0]);
      }
    } catch (err) {
      const msg = extractFriendlyError(err);
      setSyncError(msg);
      onToast('error', msg);
    } finally {
      setRefreshing(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadAdminRecords();
  }, [loadAdminRecords]);

  const handleInitStarter = async () => {
    setInitializing(true);
    try {
      await initializeStarterStorefront();
      onToast('success', 'Default categories, durations, and payment methods initialized!');
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setInitializing(false);
    }
  };

  const handleToggleAutoDeliver = async (next: boolean) => {
    try {
      await saveStorefrontSettings({
        ...settings,
        autoDeliverEnabled: next,
      });
      onToast('success', `Auto-deliver turned ${next ? 'ON' : 'OFF'}.`);
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    }
  };

  const totalRevenue = orders
    .filter((o) => o.status === 'completed')
    .reduce((s, o) => s + Number(o.price || 0), 0);
  const pendingOrders = orders.filter(
    (o) => o.status === 'processing' || o.status === 'pending' || o.status === 'out_of_stock',
  ).length;
  const pendingFunds = fundRequests.filter((f) => f.status === 'pending').length;
  const totalAvailableKeys = panels.reduce((s, p) => s + Number(p.totalAvailableStock || 0), 0);
  const needsStarterSetup =
    categories.length === 0 || durations.length === 0 || paymentMethods.length === 0;

  return (
    <div className="space-y-4 pb-8">
      {/* Dark Black + Red Premium Header */}
      <div className="relative -mx-3 sm:mx-0 rounded-b-3xl sm:rounded-2xl bg-[#070709] text-white px-4 sm:px-6 py-4 overflow-hidden shadow-md">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-10 w-44 h-40 bg-gradient-to-bl from-[#E50914] via-[#7F1D1D] to-transparent rotate-[26deg] opacity-90"
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToShop}
              className="h-9 px-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Shop
            </button>
            <div>
              <h1 className="font-sans text-xl sm:text-2xl font-black uppercase tracking-wide leading-none">
                ADMIN <span className="text-[#FF1E27]">PANEL</span>
              </h1>
              <p className="text-[11px] text-slate-300 mt-0.5 truncate">
                {settings.shopName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadAdminRecords}
            disabled={refreshing}
            className="h-9 px-4 rounded-full bg-gradient-to-b from-[#FF1E27] to-[#C40812] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Sync
          </button>
        </div>

        {/* Compact 5-Stat Strip */}
        <div className="relative z-10 grid grid-cols-5 gap-1.5 sm:gap-2 mt-4">
          {[
            { label: 'Sales', value: formatBDT(totalRevenue), icon: TrendingUp, target: 'orders' as AdminMainTab },
            { label: 'Users', value: String(users.length), icon: Users, target: 'customers' as AdminMainTab },
            { label: 'Queue', value: String(pendingOrders), icon: ShoppingBag, target: 'orders' as AdminMainTab },
            { label: 'Funds', value: String(pendingFunds), icon: Wallet, target: 'payments' as AdminMainTab },
            { label: 'Keys', value: String(totalAvailableKeys), icon: KeyRound, target: 'keys' as AdminMainTab },
          ].map((stat) => (
            <button
              key={stat.label}
              type="button"
              onClick={() => setTab(stat.target)}
              className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-2 py-2 text-left cursor-pointer transition-colors"
            >
              <div className="text-[10px] font-semibold text-slate-300 truncate">{stat.label}</div>
              <div className="font-mono text-xs sm:text-sm font-black text-white tabular-nums truncate mt-0.5">
                {stat.value}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Database Sync Error Notice */}
      {syncError && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#E50914] shrink-0 mt-0.5" />
          <div className="space-y-0.5 min-w-0">
            <div className="text-sm font-black text-rose-900">
              Admin Database Sync Error ({ACTIVE_PROJECT_ID} · {ACTIVE_DATABASE_ID})
            </div>
            <p className="text-xs text-rose-800 break-words leading-relaxed">{syncError}</p>
          </div>
        </div>
      )}

      {/* One-Click Starter Setup (shown only when store basics are missing) */}
      {needsStarterSetup && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Sparkles className="w-5 h-5 text-[#E50914] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-extrabold text-[#0A0A0C]">Setup Store Defaults</h3>
              <p className="text-xs text-slate-600">
                Add starter categories, durations &amp; bKash/Nagad/Rocket/Upay in one click.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={initializing}
            onClick={handleInitStarter}
            className="h-10 px-5 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
          >
            {initializing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Setup Defaults
          </button>
        </div>
      )}

      {/* Clean 6-Tab Essential Navigation */}
      <nav
        aria-label="Admin sections"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {ADMIN_TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`h-[40px] px-4 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-b from-[#FF1E27] to-[#C40812] text-white shadow-sm shadow-[#E50914]/30'
                  : 'bg-white text-[#0A0A0C] border border-slate-200 shadow-sm hover:border-[#E50914]/50'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* PRODUCTS (Panels + Categories + Prices) */}
      {tab === 'products' && (
        <div className="space-y-4">
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white border border-slate-200 shadow-sm">
            {(
              [
                { id: 'panels', label: 'Products' },
                { id: 'categories', label: 'Categories' },
                { id: 'pricing', label: 'Prices' },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setProductSubTab(sub.id)}
                className={`h-8 px-4 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  productSubTab === sub.id
                    ? 'bg-[#0A0A0C] text-white'
                    : 'text-slate-600 hover:text-[#0A0A0C]'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          {productSubTab === 'panels' && (
            <AdminPanelsTab
              panels={panels}
              categories={categories}
              onManagePricing={(pid) => {
                setPricingPanelId(pid);
                setProductSubTab('pricing');
              }}
              onToast={onToast}
            />
          )}

          {productSubTab === 'categories' && (
            <AdminCategoriesDurationsTab
              mode="categories"
              categories={categories}
              durations={durations}
              panels={panels}
              selectedPanelId={pricingPanelId}
              onSelectPanelId={setPricingPanelId}
              onToast={onToast}
            />
          )}

          {productSubTab === 'pricing' && (
            <AdminCategoriesDurationsTab
              mode="pricing"
              categories={categories}
              durations={durations}
              panels={panels}
              selectedPanelId={pricingPanelId}
              onSelectPanelId={setPricingPanelId}
              onToast={onToast}
            />
          )}
        </div>
      )}

      {/* ORDERS (+ Auto-Deliver Toggle) */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-extrabold text-[#0A0A0C]">Auto-Deliver Keys</div>
              <div className="text-[11px] text-slate-500">
                Automatically assign available keys when orders arrive while Admin is online.
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleToggleAutoDeliver(!(settings.autoDeliverEnabled !== false))}
              className={`h-8 px-4 rounded-full text-xs font-black uppercase cursor-pointer shrink-0 transition-colors ${
                settings.autoDeliverEnabled !== false
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {settings.autoDeliverEnabled !== false ? 'ON' : 'OFF'}
            </button>
          </div>

          <AdminOrdersFundsTab
            mode="orders"
            adminUid={adminUid}
            orders={orders}
            fundRequests={fundRequests}
            onRefresh={loadAdminRecords}
            onToast={onToast}
          />
        </div>
      )}

      {/* KEYS */}
      {tab === 'keys' && (
        <AdminKeysTab
          panels={panels}
          durations={durations}
          userKeys={userKeys}
          users={users}
          onToast={onToast}
        />
      )}

      {/* PAYMENTS */}
      {tab === 'payments' && (
        <AdminOrdersFundsTab
          mode="funds"
          adminUid={adminUid}
          orders={orders}
          fundRequests={fundRequests}
          walletTransactions={walletTransactions}
          users={users}
          paymentMethods={paymentMethods}
          onRefresh={loadAdminRecords}
          onToast={onToast}
        />
      )}

      {/* CUSTOMERS */}
      {tab === 'customers' && (
        <AdminCustomersBrandingTab
          mode="customers"
          users={users}
          settings={settings}
          paymentMethods={paymentMethods}
          announcements={announcements}
          onRefresh={loadAdminRecords}
          onToast={onToast}
        />
      )}

      {/* SHOP BRANDING, SUPPORT LINKS & PAYMENT GATEWAYS */}
      {tab === 'shop' && (
        <AdminCustomersBrandingTab
          mode="branding"
          users={users}
          settings={settings}
          paymentMethods={paymentMethods}
          announcements={announcements}
          onRefresh={loadAdminRecords}
          onToast={onToast}
        />
      )}
    </div>
  );
}
