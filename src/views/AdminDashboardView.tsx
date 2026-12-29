import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BadgeDollarSign,
  FolderTree,
  KeyRound,
  LayoutDashboard,
  Package,
  Palette,
  RefreshCw,
  ShoppingBag,
  Users,
  Wallet,
} from 'lucide-react';
import {
  fetchAllFundRequestsForAdmin,
  fetchAllOrdersForAdmin,
  fetchAllUsersForAdmin,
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
  type UserProfile,
} from '../types';
import { extractFriendlyError } from '../utils/format';
import { AdminOverviewTab } from './admin/AdminOverviewTab';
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

type AdminTabId =
  | 'overview'
  | 'panels'
  | 'categories'
  | 'pricing'
  | 'keys'
  | 'orders'
  | 'funds'
  | 'customers'
  | 'branding';

const ADMIN_TABS: { id: AdminTabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'panels', label: 'Panels', icon: Package },
  { id: 'categories', label: 'Categories', icon: FolderTree },
  { id: 'pricing', label: 'Prices', icon: BadgeDollarSign },
  { id: 'keys', label: 'Keys & Stock', icon: KeyRound },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'funds', label: 'Payments', icon: Wallet },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'branding', label: 'Branding', icon: Palette },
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
  const [tab, setTab] = useState<AdminTabId>('overview');
  const [pricingPanelId, setPricingPanelId] = useState('');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [fundRequests, setFundRequests] = useState<FundRequestRecord[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [initializing, setInitializing] = useState(false);

  const loadAdminRecords = useCallback(async () => {
    setRefreshing(true);
    try {
      const [ord, fr, usr] = await Promise.all([
        fetchAllOrdersForAdmin(),
        fetchAllFundRequestsForAdmin(),
        fetchAllUsersForAdmin(),
      ]);
      setOrders(ord);
      setFundRequests(fr);
      setUsers(usr);
    } catch (err) {
      onToast('error', extractFriendlyError(err));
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
      onToast('success', 'Starter categories, durations, and BD payment gateways initialized!');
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

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToShop}
            className="min-h-[42px] px-4 rounded-full bg-white hover:bg-slate-100 border border-slate-300 text-xs font-bold text-[#0F172A] inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Storefront
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#0F172A] leading-none">
              Admin Dashboard
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Full store control center for {settings.shopName}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadAdminRecords}
          disabled={refreshing}
          className="min-h-[42px] px-4 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Sync Data
        </button>
      </div>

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
              className={`min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#E50914] text-white shadow-sm shadow-[#E50914]/25'
                  : 'bg-white text-[#0F172A] border border-slate-300 hover:border-[#E50914]/60'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {t.label}
            </button>
          );
        })}
      </nav>

      {tab === 'overview' && (
        <AdminOverviewTab
          settings={settings}
          panels={panels}
          categories={categories}
          durations={durations}
          paymentMethods={paymentMethods}
          orders={orders}
          fundRequests={fundRequests}
          users={users}
          initializing={initializing}
          onInitializeStarter={handleInitStarter}
          onToggleAutoDeliver={handleToggleAutoDeliver}
          onSwitchTab={(t) => setTab(t as AdminTabId)}
        />
      )}

      {tab === 'panels' && (
        <AdminPanelsTab
          panels={panels}
          categories={categories}
          onManagePricing={(pid) => {
            setPricingPanelId(pid);
            setTab('pricing');
          }}
          onToast={onToast}
        />
      )}

      {tab === 'categories' && (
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

      {tab === 'pricing' && (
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

      {tab === 'keys' && (
        <AdminKeysTab panels={panels} durations={durations} onToast={onToast} />
      )}

      {tab === 'orders' && (
        <AdminOrdersFundsTab
          mode="orders"
          adminUid={adminUid}
          orders={orders}
          fundRequests={fundRequests}
          onRefresh={loadAdminRecords}
          onToast={onToast}
        />
      )}

      {tab === 'funds' && (
        <AdminOrdersFundsTab
          mode="funds"
          adminUid={adminUid}
          orders={orders}
          fundRequests={fundRequests}
          onRefresh={loadAdminRecords}
          onToast={onToast}
        />
      )}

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

      {tab === 'branding' && (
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
