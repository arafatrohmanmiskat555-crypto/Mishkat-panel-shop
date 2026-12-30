import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  KeyRound,
  LayoutGrid,
  RotateCcw,
  Search,
  Settings,
  ShoppingBag,
} from 'lucide-react';
import { ORDER_STATUS_META, type OrderRecord } from '../types';
import { copyToClipboard, formatBDT, formatDateTime } from '../utils/format';
import { ImageWithFallback } from '../components/ImageWithFallback';

interface Props {
  signedIn: boolean;
  orders: OrderRecord[];
  onRequireAuth: () => void;
  onGoToKeys: () => void;
  onBrowsePanels: () => void;
  onToast?: (type: 'success' | 'error' | 'info', msg: string) => void;
}

type OrderFilterTab = 'all' | 'pending' | 'processing' | 'completed';

const FILTER_TABS: { id: OrderFilterTab; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'all', label: 'All', icon: LayoutGrid },
  { id: 'pending', label: 'Pending', icon: Clock },
  { id: 'processing', label: 'Processing', icon: Settings },
  { id: 'completed', label: 'Completed', icon: CheckCircle2 },
];

export function OrdersView({
  signedIn,
  orders,
  onRequireAuth,
  onGoToKeys,
  onBrowsePanels,
  onToast,
}: Props) {
  const [filter, setFilter] = useState<OrderFilterTab>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyKey = async (id: string, keyValue: string) => {
    const ok = await copyToClipboard(keyValue);
    if (ok) {
      setCopiedId(id);
      onToast?.('success', 'License key copied!');
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  if (!signedIn) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
          <ShoppingBag className="w-8 h-8 text-[#E50914]" />
        </div>
        <h1 className="text-3xl font-black uppercase tracking-wide text-[#0A0A0C]">
          MY <span className="text-[#E50914]">ORDERS</span>
        </h1>
        <p className="text-sm text-slate-600">
          Sign in to track your orders, delivery statuses, and purchased keys.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="min-h-[48px] px-7 rounded-full bg-gradient-to-b from-[#FF1E27] to-[#C40812] text-white text-sm font-extrabold shadow-md shadow-[#E50914]/30 cursor-pointer"
        >
          Sign In to View Orders
        </button>
      </div>
    );
  }

  const filtered =
    filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="relative space-y-4 pb-8 min-h-[70dvh]">
      {/* Dark Black + Red Diagonal Banner Header (matching image #3) */}
      <div className="relative -mx-3 sm:mx-0 rounded-b-3xl sm:rounded-2xl bg-[#070709] text-white px-5 py-5 overflow-hidden shadow-md">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -top-10 w-44 h-40 bg-gradient-to-bl from-[#E50914] via-[#7F1D1D] to-transparent rotate-[26deg] opacity-90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-10 -bottom-10 w-24 h-28 bg-[#E50914]/45 rotate-[28deg]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-8 -bottom-10 w-36 h-20 bg-gradient-to-tr from-[#E50914]/50 to-transparent rounded-full blur-md"
        />

        <div className="relative z-10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#E50914]/15 border border-[#E50914]/40 flex items-center justify-center shrink-0">
            <Crown className="w-7 h-7 text-[#E50914] fill-[#E50914]" />
          </div>
          <div>
            <h1 className="font-sans text-2xl sm:text-3xl font-black uppercase tracking-wide leading-none">
              MY <span className="text-[#FF1E27]">ORDERS</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 font-medium tabular-nums mt-1">
              {orders.length} total {orders.length === 1 ? 'order' : 'orders'}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Pills: All, Pending, Processing, Completed (matching image #3) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {FILTER_TABS.map((opt) => {
          const Icon = opt.icon;
          const active = filter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`h-[40px] px-4 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-b from-[#FF1E27] to-[#C40812] text-white shadow-md shadow-[#E50914]/30'
                  : 'bg-white text-[#0A0A0C] border border-slate-200 shadow-sm hover:border-[#E50914]/50'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Empty State Card (matching image #3) */}
      {filtered.length === 0 ? (
        <div className="relative rounded-[26px] bg-white border border-slate-200/80 shadow-[0_10px_30px_rgba(15,23,42,0.08)] py-12 px-6 text-center overflow-hidden">
          {/* Subtle Red + Dark Bottom Wave Corners */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -left-10 w-36 h-24 rounded-tr-[60px] bg-gradient-to-tr from-[#0A0A0C] via-[#991B1B] to-[#E50914] opacity-90"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -right-10 w-36 h-24 rounded-tl-[60px] bg-gradient-to-tl from-[#0A0A0C] via-[#991B1B] to-[#E50914] opacity-90"
          />

          <div className="relative z-10 flex flex-col items-center space-y-4">
            {/* Soft Pink Halo + Open Box Illustration */}
            <div className="w-28 h-28 rounded-full bg-rose-50 flex items-center justify-center">
              <svg viewBox="0 0 120 110" className="w-24 h-24" aria-hidden="true">
                {/* Action rays */}
                <path d="M46 28l-6-12" stroke="#E50914" strokeWidth="5" strokeLinecap="round" />
                <path d="M60 22V8" stroke="#E50914" strokeWidth="5" strokeLinecap="round" />
                <path d="M74 28l6-12" stroke="#E50914" strokeWidth="5" strokeLinecap="round" />
                {/* Box back inside */}
                <polygon points="34,46 60,36 86,46 60,56" fill="#CBD5E1" />
                {/* Left flap */}
                <polygon points="18,52 34,44 60,56 40,68" fill="#E50914" />
                {/* Right flap */}
                <polygon points="102,52 86,44 60,56 80,68" fill="#DC2626" />
                {/* Box front left */}
                <polygon points="34,58 60,70 60,98 34,86" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1" />
                {/* Box front right */}
                <polygon points="86,58 60,70 60,98 86,86" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1" />
                {/* Top shadow crease */}
                <polygon points="34,58 60,70 60,56 34,46" fill="#94A3B8" opacity="0.28" />
                <polygon points="86,58 60,70 60,56 86,46" fill="#64748B" opacity="0.22" />
              </svg>
            </div>

            <div className="flex items-center justify-center gap-3 w-full max-w-xs">
              <span className="h-[2px] flex-1 bg-gradient-to-r from-transparent to-[#E50914]" />
              <h2 className="font-sans text-xl sm:text-2xl font-black text-[#0A0A0C] whitespace-nowrap">
                No Orders <span className="text-[#E50914]">Found</span>
              </h2>
              <span className="h-[2px] flex-1 bg-gradient-to-l from-transparent to-[#E50914]" />
            </div>

            <p className="text-xs sm:text-sm text-slate-600 max-w-xs leading-relaxed">
              {filter === 'all'
                ? 'Your purchased panels and delivery history will appear here.'
                : `No ${filter} orders found right now.`}
            </p>

            <button
              type="button"
              onClick={onBrowsePanels}
              className="mt-1 h-[48px] px-7 rounded-full bg-gradient-to-b from-[#FF1E27] to-[#C40812] hover:brightness-110 text-white text-sm font-extrabold inline-flex items-center gap-2 shadow-[0_8px_20px_rgba(229,9,20,0.35)] cursor-pointer transition-all"
            >
              <Search className="w-4 h-4" strokeWidth={2.6} />
              <span>Browse Panels</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="relative z-10 space-y-3">
          {filtered.map((order) => {
            const st = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
            return (
              <div
                key={order.id}
                className="rounded-2xl bg-white border border-slate-200/90 shadow-sm p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <ImageWithFallback
                      src={order.panelLogo}
                      alt={order.panelName}
                      fallbackLabel={order.panelName}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h3 className="font-sans text-base font-extrabold text-[#0A0A0C] truncate">
                          {order.panelName}
                        </h3>
                        <span className="text-xs font-semibold text-slate-500">
                          · {order.durationLabel}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                        <span className="font-mono font-bold text-[#0A0A0C]">{order.orderCode}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatDateTime(order.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-1">
                    <div className="font-mono text-base font-black text-[#0A0A0C] tabular-nums">
                      {formatBDT(order.price)}
                    </div>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wide ${st.bgClass} ${st.colorClass}`}
                    >
                      {st.label}
                    </span>
                  </div>
                </div>

                {order.refunded && (
                  <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 inline-flex items-center gap-1.5 font-semibold">
                    <RotateCcw className="w-3.5 h-3.5" />
                    Refunded to wallet
                  </div>
                )}

                {order.recoveryNote && (
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 leading-relaxed">
                    {order.recoveryNote}
                  </p>
                )}

                {order.status === 'completed' && order.deliveredKeyValue && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2.5 flex items-center justify-between gap-2">
                    <code className="font-mono text-xs sm:text-sm font-bold text-emerald-800 break-all select-all">
                      {order.deliveredKeyValue}
                    </code>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyKey(order.id, order.deliveredKeyValue!)}
                        className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === order.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedId === order.id ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={onGoToKeys}
                        className="h-8 px-2.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <KeyRound className="w-3 h-3" />
                        Key
                      </button>
                    </div>
                  </div>
                )}

                {order.status === 'completed' && !order.deliveredKeyValue && (
                  <button
                    type="button"
                    onClick={onGoToKeys}
                    className="h-9 px-4 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    View Key in My Keys
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Subtle Watermark M-Crown Emblem matching image #3 */}
      <div
        aria-hidden="true"
        className="pointer-events-none flex justify-center pt-4 opacity-[0.14] select-none"
      >
        <div className="flex flex-col items-center">
          <Crown className="w-16 h-12 text-[#E50914] fill-[#E50914] -mb-2" />
          <span className="font-display text-8xl font-black tracking-tighter text-[#0A0A0C] leading-none">
            M
          </span>
        </div>
      </div>
    </div>
  );
}
