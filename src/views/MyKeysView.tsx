import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  LayoutGrid,
  ShoppingCart,
} from 'lucide-react';
import { type OrderRecord, type UserKeyRecord } from '../types';
import {
  copyToClipboard,
  formatBDT,
  formatCountdown,
  formatDateTime,
} from '../utils/format';
import { ImageWithFallback } from '../components/ImageWithFallback';

interface Props {
  signedIn: boolean;
  keys: UserKeyRecord[];
  orders: OrderRecord[];
  onRequireAuth: () => void;
  onBrowsePanels: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function MyKeysView({
  signedIn,
  keys,
  orders,
  onRequireAuth,
  onBrowsePanels,
  onToast,
}: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState<'all' | 'active' | 'expired'>('all');
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Live 1-second countdown timer so 1-hour (and any) keys tick & expire automatically
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const orderMap = useMemo(() => {
    const map = new Map<string, OrderRecord>();
    orders.forEach((o) => map.set(o.id, o));
    return map;
  }, [orders]);

  if (!signedIn) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
          <KeyRound className="w-8 h-8 text-[#E50914]" />
        </div>
        <h1 className="text-3xl font-black uppercase tracking-wide text-[#0A0A0C]">
          MY <span className="text-[#E50914]">KEYS</span>
        </h1>
        <p className="text-sm text-slate-600">
          Sign in to access and copy your purchased license keys anytime.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="min-h-[48px] px-7 rounded-full bg-gradient-to-b from-[#FF1E27] to-[#C40812] text-white text-sm font-extrabold shadow-md shadow-[#E50914]/30 cursor-pointer"
        >
          Sign In to View Keys
        </button>
      </div>
    );
  }

  const enriched = keys.map((k) => {
    const cd = formatCountdown(k.expiresAt, nowMs);
    const isExpired = k.revoked || cd.expired;
    const matchedOrder = orderMap.get(k.orderId);
    return {
      ...k,
      remainingText: k.revoked ? 'Revoked' : cd.text,
      isExpired,
      pricePaid: matchedOrder?.price,
    };
  });

  const filtered = enriched.filter((k) => {
    if (filter === 'active') return !k.isExpired;
    if (filter === 'expired') return k.isExpired;
    return true;
  });

  const activeCount = enriched.filter((k) => !k.isExpired).length;

  const handleCopy = async (id: string, keyValue: string, isExpired: boolean) => {
    if (isExpired) {
      onToast('error', 'This key has expired and can no longer be used.');
      return;
    }
    const ok = await copyToClipboard(keyValue);
    if (ok) {
      setCopiedId(id);
      onToast('success', 'License key copied!');
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="relative space-y-4 pb-8 min-h-[70dvh]">
      {/* Page Title with diagonal corner accent (matching image #5) */}
      <div className="relative pt-1 pb-1">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-4 -right-3 w-28 h-24 bg-gradient-to-bl from-[#0A0A0C] via-[#991B1B] to-[#E50914] rotate-[22deg] opacity-90 rounded-bl-3xl"
        />
        <div className="relative z-10 flex flex-col gap-3">
          <div>
            <h1 className="font-sans text-3xl sm:text-4xl font-black uppercase tracking-tight leading-none">
              <span className="text-[#0A0A0C]">MY </span>
              <span className="text-[#E50914]">KEYS</span>
            </h1>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="h-[3px] w-12 rounded-full bg-[#E50914]" />
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                {activeCount} active · {enriched.length - activeCount} expired
              </span>
            </div>
          </div>

          {/* 3 Filter Pills matching image #5 */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {(
              [
                { id: 'all', label: 'All', icon: LayoutGrid, activeColor: 'text-white' },
                { id: 'active', label: 'Active', icon: CheckCircle2, activeColor: 'text-white', idleIconColor: 'text-emerald-500' },
                { id: 'expired', label: 'Expired', icon: Clock, activeColor: 'text-white', idleIconColor: 'text-slate-500' },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`h-[40px] px-5 rounded-full text-xs sm:text-sm font-extrabold whitespace-nowrap inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-b from-[#FF1E27] to-[#C40812] text-white shadow-md shadow-[#E50914]/30'
                      : 'bg-white text-[#0A0A0C] border border-slate-200 shadow-sm hover:border-[#E50914]/50'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? tab.activeColor : 'idleIconColor' in tab ? tab.idleIconColor : ''
                    }`}
                  />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Empty State Card matching image #5 */}
      {filtered.length === 0 ? (
        <div className="relative rounded-[24px] bg-white border-[2px] border-[#E50914] shadow-[0_12px_32px_rgba(15,23,42,0.1)] py-10 px-5 sm:px-8 text-center overflow-hidden">
          {/* Sharp Red & Black Corner Geometric Accents */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-8 -left-8 w-24 h-20 bg-gradient-to-br from-[#E50914] via-[#0A0A0C] to-transparent rotate-12"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-8 -right-8 w-24 h-20 bg-gradient-to-bl from-[#0A0A0C] via-[#E50914] to-transparent -rotate-12"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-8 -left-8 w-24 h-20 bg-gradient-to-tr from-[#0A0A0C] via-[#E50914] to-transparent -rotate-12"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-8 -right-8 w-24 h-20 bg-gradient-to-tl from-[#E50914] via-[#0A0A0C] to-transparent rotate-12"
          />

          <div className="relative z-10 flex flex-col items-center space-y-4">
            {/* Key Illustration with Glowing Red Ring & Side Crowns */}
            <div className="relative flex items-center justify-center w-full py-2">
              <Crown className="w-9 h-9 text-slate-300 fill-slate-300/80 absolute left-3 sm:left-10 -rotate-12" aria-hidden="true" />
              <div className="relative w-32 h-32 flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="absolute w-32 h-14 rounded-full border-[5px] border-[#E50914] -rotate-12 shadow-[0_0_24px_rgba(229,9,20,0.45)]"
                />
                <div className="relative z-10 -rotate-45 flex flex-col items-center drop-shadow-[0_10px_16px_rgba(0,0,0,0.35)]">
                  <div className="w-16 h-16 rounded-full bg-[#0A0A0C] border-[4px] border-slate-300 flex flex-col items-center justify-center">
                    <Crown className="w-5 h-5 text-[#E50914] fill-[#E50914] -mb-0.5" />
                    <span className="font-display text-2xl font-black text-white leading-none">
                      M
                    </span>
                  </div>
                  <div className="w-4 h-12 bg-gradient-to-b from-slate-300 via-[#0A0A0C] to-slate-400 rounded-b-md -mt-1 relative">
                    <span className="absolute right-0 bottom-2 w-3 h-2 bg-slate-300 rounded-r-sm" />
                    <span className="absolute right-0 bottom-5 w-2.5 h-2 bg-slate-300 rounded-r-sm" />
                  </div>
                </div>
              </div>
              <Crown className="w-9 h-9 text-slate-300 fill-slate-300/80 absolute right-3 sm:right-10 rotate-12" aria-hidden="true" />
            </div>

            <div className="space-y-1.5">
              <h2 className="font-sans text-xl sm:text-2xl font-black uppercase tracking-tight text-[#0A0A0C]">
                NO <span className="text-[#E50914]">LICENSE</span> KEYS YET
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xs mx-auto leading-relaxed">
                {filter === 'all'
                  ? 'Keys delivered from completed orders appear here instantly with one-click copy.'
                  : filter === 'active'
                    ? 'You currently have no active license keys.'
                    : 'No expired license keys.'}
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 w-full max-w-xs pt-1">
              <span className="h-[3px] flex-1 rounded-full bg-gradient-to-r from-transparent to-[#E50914]" />
              <button
                type="button"
                onClick={onBrowsePanels}
                className="h-[48px] px-7 rounded-full bg-gradient-to-b from-[#FF1E27] via-[#E50914] to-[#A5050E] hover:brightness-110 text-white text-sm font-black inline-flex items-center gap-2 shadow-[0_8px_22px_rgba(229,9,20,0.4)] border border-red-300/60 cursor-pointer whitespace-nowrap transition-all"
              >
                <ShoppingCart className="w-4 h-4 shrink-0" />
                <span>Shop Panels</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
              <span className="h-[3px] flex-1 rounded-full bg-gradient-to-l from-transparent to-[#E50914]" />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const revealed = revealedIds[item.id] !== false;
            const maskedKey =
              item.licenseKey.length > 8
                ? `${item.licenseKey.slice(0, 4)}••••••••${item.licenseKey.slice(-4)}`
                : '••••••••';

            return (
              <div
                key={item.id}
                className={`rounded-2xl bg-white border shadow-sm p-4 sm:p-5 space-y-3.5 ${
                  item.isExpired ? 'border-slate-300 opacity-90' : 'border-[#E50914]/40'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ImageWithFallback
                      src={item.panelLogo}
                      alt={item.panelName}
                      fallbackLabel={item.panelName}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="font-sans text-base sm:text-lg font-black tracking-tight text-[#0A0A0C] truncate">
                        {item.panelName}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">{item.durationLabel}</span>
                        {typeof item.pricePaid === 'number' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono font-bold text-[#0A0A0C]">
                              {formatBDT(item.pricePaid)}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-600">{item.orderCode}</span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider shrink-0 ${
                      item.revoked
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : item.isExpired
                          ? 'bg-slate-100 text-slate-600 border border-slate-300'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {item.revoked ? 'Revoked' : item.isExpired ? 'Expired' : 'Active'}
                  </span>
                </div>

                {/* Live Countdown Banner */}
                <div
                  className={`rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold ${
                    item.isExpired
                      ? 'bg-rose-50 border border-rose-200 text-rose-700'
                      : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {item.isExpired ? (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 shrink-0 animate-pulse" />
                    )}
                    {item.revoked
                      ? 'Key Revoked — Disabled'
                      : item.isExpired
                        ? 'Expired — This key no longer works'
                        : 'Live Countdown'}
                  </span>
                  <span className="font-mono text-sm font-black tabular-nums">
                    {item.remainingText}
                  </span>
                </div>

                {/* Key Box + Copy */}
                <div
                  className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${
                    item.isExpired ? 'bg-slate-100 border-slate-300' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <code
                    className={`font-mono text-xs sm:text-sm font-bold break-all select-all ${
                      item.isExpired ? 'text-slate-400 line-through' : 'text-[#0A0A0C]'
                    }`}
                  >
                    {revealed ? item.licenseKey : maskedKey}
                  </code>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedIds((prev) => ({ ...prev, [item.id]: !revealed }))
                      }
                      aria-label={revealed ? 'Hide key' : 'Show key'}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-white text-slate-600 hover:text-[#0A0A0C] border border-slate-300 cursor-pointer"
                    >
                      {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      disabled={item.isExpired}
                      onClick={() => handleCopy(item.id, item.licenseKey, item.isExpired)}
                      className={`min-h-[36px] px-3.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        item.isExpired
                          ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                          : 'bg-[#E50914] hover:bg-[#C40812] text-white'
                      }`}
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {item.isExpired ? 'Expired' : copiedId === item.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                {/* Timestamps */}
                <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
                  <div>
                    <div className="text-slate-400">Purchased</div>
                    <div className="text-slate-700 font-semibold tabular-nums mt-0.5">
                      {formatDateTime(item.purchasedAt)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Expires</div>
                    <div className="text-slate-700 font-semibold tabular-nums mt-0.5">
                      {formatDateTime(item.expiresAt)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
