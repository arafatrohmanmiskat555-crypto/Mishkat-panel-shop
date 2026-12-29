import { useState } from 'react';
import { KeyRound, Package, RotateCcw, ShoppingBag } from 'lucide-react';
import { ORDER_STATUS_META, type OrderRecord, type OrderStatus } from '../types';
import { formatBDT, formatDateTime } from '../utils/format';
import { ImageWithFallback } from '../components/ImageWithFallback';

interface Props {
  signedIn: boolean;
  orders: OrderRecord[];
  onRequireAuth: () => void;
  onGoToKeys: () => void;
  onBrowsePanels: () => void;
}

const FILTER_OPTIONS: { id: 'all' | OrderStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'processing', label: 'Processing' },
  { id: 'completed', label: 'Completed' },
  { id: 'out_of_stock', label: 'Out of Stock' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'updating', label: 'Updating' },
  { id: 'cancelled', label: 'Cancelled' },
];

export function OrdersView({
  signedIn,
  orders,
  onRequireAuth,
  onGoToKeys,
  onBrowsePanels,
}: Props) {
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');

  if (!signedIn) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
          <ShoppingBag className="w-8 h-8 text-[#E50914]" />
        </div>
        <h1 className="text-3xl font-bold uppercase tracking-wide text-[#0F172A]">My Orders</h1>
        <p className="text-sm text-slate-600">
          Sign in to track your orders, delivery statuses, and refund protections.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="min-h-[48px] px-7 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
        >
          Sign In to View Orders
        </button>
      </div>
    );
  }

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="space-y-5 pb-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#0F172A]">
          My Orders
        </h1>
        <p className="text-sm text-slate-500 tabular-nums">
          {orders.length} total {orders.length === 1 ? 'order' : 'orders'}
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setFilter(opt.id)}
            className={`min-h-[38px] px-4 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filter === opt.id
                ? 'bg-[#E50914] text-white shadow-sm'
                : 'bg-white text-[#0F172A] border border-slate-300 hover:border-[#E50914]/50'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm py-14 px-6 text-center space-y-3">
          <Package className="w-9 h-9 text-slate-400 mx-auto" />
          <h2 className="text-xl font-bold uppercase text-[#0F172A]">No Orders Found</h2>
          <p className="text-sm text-slate-500">
            {filter === 'all'
              ? 'Your purchased panels and delivery history will appear here.'
              : 'No orders match the selected status filter.'}
          </p>
          {filter === 'all' && (
            <button
              type="button"
              onClick={onBrowsePanels}
              className="min-h-[44px] px-6 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold cursor-pointer transition-colors"
            >
              Browse Panels
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const st = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
            return (
              <div
                key={order.id}
                className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <ImageWithFallback
                    src={order.panelLogo}
                    alt={order.panelName}
                    fallbackLabel=""
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <h3 className="text-base font-bold text-[#0F172A] font-sans truncate">
                        {order.panelName}
                      </h3>
                      <span className="text-xs text-slate-500">· {order.durationLabel}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-700">{order.orderCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDateTime(order.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-bold ${st.colorClass}`}>{st.label}</span>
                      {order.refunded && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 inline-flex items-center gap-1 font-semibold">
                            <RotateCcw className="w-3 h-3" />
                            Refunded
                          </span>
                        </>
                      )}
                    </div>
                    {order.recoveryNote && (
                      <p className="text-xs text-slate-600 leading-relaxed pt-1">
                        {order.recoveryNote}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 border-t sm:border-t-0 border-slate-200 pt-3 sm:pt-0">
                  <div className="font-mono text-lg font-bold text-[#0F172A] tabular-nums">
                    {formatBDT(order.price)}
                  </div>
                  {order.status === 'completed' && (
                    <button
                      type="button"
                      onClick={onGoToKeys}
                      className="min-h-[40px] px-4 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      View Key
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
