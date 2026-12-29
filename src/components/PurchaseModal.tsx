import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  AlertTriangle,
  Ban,
  Check,
  Clock,
  Copy,
  KeyRound,
  Loader2,
  PackageX,
  RefreshCw,
  ShieldCheck,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { db } from '../firebase';
import { deliverKeyForOrder, getPanelPricing, placeOrderWithWallet } from '../services/shopService';
import {
  PANEL_STATUS_META,
  type OrderRecord,
  type Panel,
  type PanelPricing,
  type UserProfile,
} from '../types';
import { copyToClipboard, extractFriendlyError, formatBDT } from '../utils/format';
import { ImageWithFallback } from './ImageWithFallback';

interface Props {
  panel: Panel | null;
  onClose: () => void;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  isVerified: boolean;
  onRequireAuth: () => void;
  onGoToWallet: () => void;
  onGoToKeys: () => void;
  onGoToOrders: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function PurchaseModal({
  panel,
  onClose,
  userProfile,
  isAdmin,
  isVerified,
  onRequireAuth,
  onGoToWallet,
  onGoToKeys,
  onGoToOrders,
  onToast,
}: Props) {
  const [pricingList, setPricingList] = useState<PanelPricing[]>([]);
  const [loadingPricing, setLoadingPricing] = useState(false);
  const [selectedId, setSelectedId] = useState<string>('');
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState('');
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [liveOrder, setLiveOrder] = useState<OrderRecord | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!panel) {
      setPricingList([]);
      setSelectedId('');
      setActiveOrderId(null);
      setLiveOrder(null);
      setError('');
      return;
    }

    let cancelled = false;
    setLoadingPricing(true);
    setError('');
    setActiveOrderId(null);
    setLiveOrder(null);

    getPanelPricing(panel.id)
      .then((items) => {
        if (cancelled) return;
        const enabled = items.filter((i) => i.isEnabled && i.price > 0);
        setPricingList(enabled);
        const firstInStock = enabled.find((i) => i.availableStock > 0) || enabled[0];
        setSelectedId(firstInStock ? firstInStock.durationId : '');
      })
      .catch((err) => {
        if (!cancelled) setError(extractFriendlyError(err));
      })
      .finally(() => {
        if (!cancelled) setLoadingPricing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [panel]);

  useEffect(() => {
    if (!activeOrderId) return;
    const unsub = onSnapshot(
      doc(db, 'orders', activeOrderId),
      (snap) => {
        if (snap.exists()) {
          setLiveOrder({ id: snap.id, ...(snap.data() as Omit<OrderRecord, 'id'>) });
        }
      },
      (err) => console.error('Order live watch error:', err),
    );
    return unsub;
  }, [activeOrderId]);

  if (!panel) return null;

  const statusMeta = PANEL_STATUS_META[panel.status] || PANEL_STATUS_META.available;
  const isLocked = !statusMeta.canBuy;
  const selected = pricingList.find((p) => p.durationId === selectedId) || null;
  const hourlyOptions = pricingList.filter((p) => p.group === 'hourly');
  const dailyOptions = pricingList.filter((p) => p.group === 'daily');
  const walletBalance = userProfile?.walletBalance ?? 0;
  const hasEnoughBalance = selected ? walletBalance >= selected.price : false;

  const handleCopyKey = async (key: string) => {
    const ok = await copyToClipboard(key);
    if (ok) {
      setCopied(true);
      onToast('success', 'License key copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleBuy = async () => {
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    if (!isVerified) {
      setError('Please verify your email address from the Account tab before purchasing.');
      return;
    }
    if (!selected) return;
    if (isLocked) {
      setError(`${statusMeta.label} — Ordering is currently disabled for this panel.`);
      return;
    }
    if (selected.availableStock < 1) {
      setError('OUT OF STOCK — Please choose another duration or check back later.');
      return;
    }
    if (walletBalance < selected.price) {
      setError(`Insufficient balance. Add ${formatBDT(selected.price - walletBalance)} to complete this purchase.`);
      return;
    }

    setBuying(true);
    setError('');
    try {
      const { orderId, orderCode } = await placeOrderWithWallet({
        userId: userProfile.uid,
        userEmail: userProfile.email,
        userName: userProfile.displayName,
        panel,
        pricing: selected,
      });
      setActiveOrderId(orderId);
      onToast('success', `Order ${orderCode} placed! Checking key delivery...`);

      if (isAdmin) {
        const res = await deliverKeyForOrder(orderId);
        if (res.success) {
          onToast('success', 'License key delivered instantly!');
        } else if (res.outOfStock) {
          onToast('info', 'Out of stock right now — order queued for recovery or refund.');
        }
      }

      setPricingList((prev) =>
        prev.map((item) =>
          item.durationId === selected.durationId && isAdmin
            ? {
                ...item,
                availableStock: Math.max(0, item.availableStock - 1),
                soldStock: item.soldStock + 1,
              }
            : item,
        ),
      );
    } catch (err) {
      setError(extractFriendlyError(err));
    } finally {
      setBuying(false);
    }
  };

  const LockIcon =
    panel.status === 'maintenance'
      ? Wrench
      : panel.status === 'updating'
        ? RefreshCw
        : Ban;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Purchase ${panel.name}`}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <ImageWithFallback
              src={panel.logoUrl || panel.imageUrl}
              alt={panel.name}
              className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-2xl font-bold tracking-wide text-[#0F172A] leading-none truncate">
                {panel.name}
              </h2>
              <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                <span>{panel.categoryName}</span>
                <span aria-hidden="true">·</span>
                <span className={`font-semibold ${statusMeta.colorClass}`}>
                  {statusMeta.shortLabel}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close purchase modal"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:text-[#0F172A] hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {activeOrderId && (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 space-y-4">
              {liveOrder?.status === 'completed' && liveOrder.deliveredKeyValue ? (
                <>
                  <div className="flex items-center gap-3 text-emerald-600">
                    <ShieldCheck className="w-6 h-6 shrink-0" />
                    <div>
                      <h3 className="text-xl font-bold tracking-wide uppercase text-[#0F172A]">
                        Key Delivered Instantly
                      </h3>
                      <p className="text-xs text-slate-500 font-mono">
                        Order {liveOrder.orderCode} · {liveOrder.durationLabel}
                      </p>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-emerald-300 p-4 flex items-center justify-between gap-3 shadow-sm">
                    <code className="font-mono text-sm sm:text-base text-emerald-700 font-semibold break-all select-all">
                      {liveOrder.deliveredKeyValue}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopyKey(liveOrder.deliveredKeyValue!)}
                      className="min-h-[42px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onGoToKeys();
                      }}
                      className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-semibold cursor-pointer transition-colors"
                    >
                      Open My Keys
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onGoToOrders();
                      }}
                      className="min-h-[44px] px-4 rounded-xl bg-white hover:bg-slate-100 text-[#0F172A] text-sm font-medium border border-slate-300 cursor-pointer transition-colors"
                    >
                      View Order
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    <Loader2 className="w-5 h-5 text-sky-600 animate-spin mt-1 shrink-0" />
                    <div className="space-y-1">
                      <h3 className="text-xl font-bold tracking-wide uppercase text-[#0F172A]">
                        {liveOrder?.status === 'out_of_stock'
                          ? 'Awaiting Fresh Stock'
                          : 'Payment Verified — Preparing Key'}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {liveOrder?.orderCode ? `Order ${liveOrder.orderCode}: ` : ''}
                        Your payment of{' '}
                        <span className="font-mono font-bold text-[#0F172A]">
                          {formatBDT(liveOrder?.price || selected?.price || 0)}
                        </span>{' '}
                        is safely held. Once assigned, your key will appear automatically right
                        here and inside <strong>My Keys</strong>. Full Order Recovery &amp; Wallet
                        Refund protection applies.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onGoToOrders();
                      }}
                      className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-semibold cursor-pointer transition-colors"
                    >
                      Track in My Orders
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="min-h-[44px] px-4 rounded-xl bg-white hover:bg-slate-100 text-[#0F172A] text-sm font-medium border border-slate-300 cursor-pointer transition-colors"
                    >
                      Continue Browsing
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {!activeOrderId && (
            <>
              <p className="text-sm text-slate-600 leading-relaxed">
                {panel.description || 'Verified digital panel with fast key delivery.'}
              </p>

              {isLocked && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
                  <LockIcon className={`w-5 h-5 shrink-0 mt-0.5 ${statusMeta.colorClass}`} />
                  <div className="space-y-1">
                    <div className={`text-sm font-bold tracking-wide uppercase ${statusMeta.colorClass}`}>
                      {statusMeta.label}
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {panel.statusMessage ||
                        'Ordering is temporarily paused while this panel is being updated or serviced.'}
                    </p>
                  </div>
                </div>
              )}

              {loadingPricing ? (
                <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-[#E50914]" />
                  Loading key durations and live stock...
                </div>
              ) : pricingList.length === 0 ? (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-6 text-center space-y-1.5">
                  <PackageX className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">
                    No key durations priced yet
                  </p>
                  <p className="text-xs text-slate-500">
                    Admin can configure custom hourly &amp; daily prices from the Admin Dashboard.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {hourlyOptions.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] uppercase tracking-wide">
                        <Clock className="w-3.5 h-3.5 text-[#E50914]" />
                        <span>Hourly Keys</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {hourlyOptions.map((item) => {
                          const active = selectedId === item.durationId;
                          const oos = item.availableStock < 1;
                          return (
                            <button
                              key={item.durationId}
                              type="button"
                              onClick={() => {
                                setSelectedId(item.durationId);
                                setError('');
                              }}
                              className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer min-h-[76px] flex flex-col justify-between ${
                                active
                                  ? 'bg-rose-50 border-[#E50914] text-[#0F172A] shadow-sm'
                                  : oos
                                    ? 'bg-slate-50 border-slate-200 text-slate-400'
                                    : 'bg-white border-slate-200 text-[#0F172A] hover:border-slate-400'
                              }`}
                            >
                              <div className="text-xs font-bold truncate">
                                {item.durationLabel}
                              </div>
                              <div className="flex items-baseline justify-between gap-2 mt-2">
                                <span className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                                  {formatBDT(item.price)}
                                </span>
                                <span
                                  className={`text-[11px] font-semibold tabular-nums ${
                                    oos ? 'text-rose-600' : 'text-emerald-600'
                                  }`}
                                >
                                  {oos ? 'OUT' : `${item.availableStock} left`}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {dailyOptions.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] uppercase tracking-wide">
                        <KeyRound className="w-3.5 h-3.5 text-[#E50914]" />
                        <span>Daily Keys</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {dailyOptions.map((item) => {
                          const active = selectedId === item.durationId;
                          const oos = item.availableStock < 1;
                          return (
                            <button
                              key={item.durationId}
                              type="button"
                              onClick={() => {
                                setSelectedId(item.durationId);
                                setError('');
                              }}
                              className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer min-h-[76px] flex flex-col justify-between ${
                                active
                                  ? 'bg-rose-50 border-[#E50914] text-[#0F172A] shadow-sm'
                                  : oos
                                    ? 'bg-slate-50 border-slate-200 text-slate-400'
                                    : 'bg-white border-slate-200 text-[#0F172A] hover:border-slate-400'
                              }`}
                            >
                              <div className="text-xs font-bold truncate">
                                {item.durationLabel}
                              </div>
                              <div className="flex items-baseline justify-between gap-2 mt-2">
                                <span className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                                  {formatBDT(item.price)}
                                </span>
                                <span
                                  className={`text-[11px] font-semibold tabular-nums ${
                                    oos ? 'text-rose-600' : 'text-emerald-600'
                                  }`}
                                >
                                  {oos ? 'OUT' : `${item.availableStock} left`}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {selected && userProfile && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Wallet className="w-5 h-5 text-[#E50914] shrink-0" />
                    <div>
                      <div className="text-[11px] text-slate-500">Your Wallet Balance</div>
                      <div className="font-mono text-base font-bold text-[#0F172A] tabular-nums">
                        {formatBDT(walletBalance)}
                      </div>
                    </div>
                  </div>

                  {!hasEnoughBalance && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onGoToWallet();
                      }}
                      className="min-h-[40px] px-3.5 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Add {formatBDT(selected.price - walletBalance)}
                    </button>
                  )}
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-800 leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-[#E50914] shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </>
          )}
        </div>

        {!activeOrderId && (
          <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-4 shrink-0">
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 truncate">
                {selected ? selected.durationLabel : 'Select duration'}
              </div>
              <div className="font-mono text-xl font-bold text-[#0F172A] tabular-nums leading-tight">
                {selected ? formatBDT(selected.price) : '—'}
              </div>
            </div>

            {selected && userProfile && !hasEnoughBalance && !isLocked && selected.availableStock > 0 ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToWallet();
                }}
                className="min-h-[48px] px-6 rounded-xl bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-sm"
              >
                <Wallet className="w-4 h-4" />
                Add Fund to Buy
              </button>
            ) : (
              <button
                type="button"
                disabled={isLocked || (selected ? selected.availableStock < 1 : true) || buying}
                onClick={handleBuy}
                className="min-h-[48px] px-6 rounded-xl bg-[#E50914] hover:bg-[#C40812] disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shadow-sm"
              >
                {buying && <Loader2 className="w-4 h-4 animate-spin" />}
                {isLocked
                  ? statusMeta.shortLabel
                  : !selected
                    ? 'Unavailable'
                    : selected.availableStock < 1
                      ? 'OUT OF STOCK'
                      : !userProfile
                        ? 'Sign In to Buy'
                        : 'Confirm & Buy Now'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
