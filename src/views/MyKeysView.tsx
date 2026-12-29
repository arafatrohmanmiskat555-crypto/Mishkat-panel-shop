import { useState } from 'react';
import { Check, Copy, Eye, EyeOff, KeyRound } from 'lucide-react';
import { type UserKeyRecord } from '../types';
import { copyToClipboard, formatDateTime, formatRemaining } from '../utils/format';
import { ImageWithFallback } from '../components/ImageWithFallback';

interface Props {
  signedIn: boolean;
  keys: UserKeyRecord[];
  onRequireAuth: () => void;
  onBrowsePanels: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function MyKeysView({
  signedIn,
  keys,
  onRequireAuth,
  onBrowsePanels,
  onToast,
}: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState<'all' | 'active' | 'expired'>('all');

  if (!signedIn) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
          <KeyRound className="w-8 h-8 text-[#E50914]" />
        </div>
        <h1 className="text-3xl font-bold uppercase tracking-wide text-[#0F172A]">My Keys</h1>
        <p className="text-sm text-slate-600">
          Sign in to access and copy your purchased license keys anytime.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="min-h-[48px] px-7 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
        >
          Sign In to View Keys
        </button>
      </div>
    );
  }

  const enriched = keys.map((k) => {
    const rem = formatRemaining(k.expiresAt);
    const isExpired = k.revoked || rem.expired;
    return { ...k, remainingText: k.revoked ? 'Revoked' : rem.text, isExpired };
  });

  const filtered = enriched.filter((k) => {
    if (filter === 'active') return !k.isExpired;
    if (filter === 'expired') return k.isExpired;
    return true;
  });

  const activeCount = enriched.filter((k) => !k.isExpired).length;

  const handleCopy = async (id: string, keyValue: string) => {
    const ok = await copyToClipboard(keyValue);
    if (ok) {
      setCopiedId(id);
      onToast('success', 'License key copied!');
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="space-y-5 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#0F172A]">
            My Keys
          </h1>
          <p className="text-sm text-slate-500 tabular-nums">
            {activeCount} active · {enriched.length - activeCount} expired/revoked
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white border border-slate-200 shadow-sm self-start">
          {(['all', 'active', 'expired'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[36px] px-4 rounded-full text-xs font-bold capitalize transition-colors cursor-pointer ${
                filter === tab ? 'bg-[#E50914] text-white' : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm py-14 px-6 text-center space-y-3">
          <KeyRound className="w-9 h-9 text-slate-400 mx-auto" />
          <h2 className="text-xl font-bold uppercase text-[#0F172A]">No License Keys Yet</h2>
          <p className="text-sm text-slate-500">
            Keys delivered from completed orders appear here instantly with one-click copy.
          </p>
          <button
            type="button"
            onClick={onBrowsePanels}
            className="min-h-[44px] px-6 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold cursor-pointer transition-colors"
          >
            Shop Panels
          </button>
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
                className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ImageWithFallback
                      src={item.panelLogo}
                      alt={item.panelName}
                      fallbackLabel=""
                      className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold tracking-wide text-[#0F172A] truncate">
                        {item.panelName}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                        <span>{item.durationLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-700 font-semibold">{item.orderCode}</span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold uppercase tracking-wider shrink-0 ${
                      item.revoked
                        ? 'text-rose-600'
                        : item.isExpired
                          ? 'text-slate-400'
                          : 'text-emerald-600'
                    }`}
                  >
                    {item.revoked ? 'Revoked' : item.isExpired ? 'Expired' : 'Active'}
                  </span>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-2">
                  <code className="font-mono text-sm font-semibold text-[#0F172A] break-all select-all">
                    {revealed ? item.licenseKey : maskedKey}
                  </code>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedIds((prev) => ({ ...prev, [item.id]: !revealed }))
                      }
                      aria-label={revealed ? 'Hide key' : 'Show key'}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-white text-slate-600 hover:text-[#0F172A] border border-slate-300 cursor-pointer transition-colors"
                    >
                      {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.licenseKey)}
                      className="min-h-[38px] px-3.5 rounded-lg bg-[#E50914] hover:bg-[#C40812] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedId === item.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-100">
                  <div>
                    <div className="text-slate-400">Purchased</div>
                    <div className="text-slate-700 font-medium tabular-nums mt-0.5">
                      {formatDateTime(item.purchasedAt)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Expires</div>
                    <div className="text-slate-700 font-medium tabular-nums mt-0.5">
                      {formatDateTime(item.expiresAt)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Remaining</div>
                    <div
                      className={`font-bold tabular-nums mt-0.5 ${
                        item.isExpired ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {item.remainingText}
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
