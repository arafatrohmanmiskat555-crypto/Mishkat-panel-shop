import { useState } from 'react';
import { Crown, Loader2, RefreshCw, ShieldCheck, Sparkles, X } from 'lucide-react';
import { APP_VERSION, performSafeAppUpdate, type RemoteVersionInfo } from '../utils/appVersion';

interface Props {
  open: boolean;
  updateInfo: RemoteVersionInfo | null;
  swUpdateReady?: boolean;
  onLater: () => void;
}

export function UpdatePromptModal({ open, updateInfo, swUpdateReady, onLater }: Props) {
  const [updating, setUpdating] = useState(false);

  if (!open || (!updateInfo && !swUpdateReady)) return null;

  const targetVersion = updateInfo?.version || 'Latest';
  const title = updateInfo?.title || 'New Version Available!';
  const notes =
    updateInfo?.notes ||
    'A newer version of MISHKAT PANEL SHOP is ready with the latest features and design improvements.';

  const handleUpdate = async () => {
    setUpdating(true);
    await performSafeAppUpdate();
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="New version update available"
    >
      <div className="relative w-full max-w-[380px] rounded-[26px] bg-white border-[2px] border-[#E50914] shadow-[0_24px_60px_rgba(0,0,0,0.45)] overflow-hidden">
        {/* Corner Slashes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 bg-gradient-to-bl from-[#0A0A0C] via-[#991B1B] to-[#E50914] rotate-12 opacity-90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 -left-8 w-24 h-20 bg-gradient-to-tr from-[#E50914] via-[#0A0A0C] to-transparent rotate-12 opacity-80"
        />

        {!updateInfo?.forceReload && !updating && (
          <button
            type="button"
            onClick={onLater}
            aria-label="Dismiss update popup"
            className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-[#0A0A0C] hover:bg-[#E50914] text-white border border-white/80 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="relative z-10 p-6 text-center space-y-4">
          {/* Crown + Update Icon */}
          <div className="relative inline-flex items-center justify-center mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-b from-[#FF2530] to-[#A5050E] text-white flex items-center justify-center shadow-[0_10px_24px_rgba(229,9,20,0.4)]">
              <RefreshCw className={`w-8 h-8 ${updating ? 'animate-spin' : ''}`} strokeWidth={2.4} />
            </div>
            <Crown className="absolute -top-3 -right-2 w-6 h-6 text-[#0A0A0C] fill-[#E50914] rotate-12" />
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-[#E50914] text-[11px] font-black uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>v{APP_VERSION} → v{targetVersion}</span>
            </div>

            <h2 className="text-xl font-black text-[#0A0A0C] tracking-tight">{title}</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{notes}</p>
          </div>

          {/* Data Safety Guarantee */}
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-center gap-2 text-left">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="text-[11px] font-bold text-emerald-800 leading-snug">
              Your login, wallet balance, orders &amp; purchased keys stay 100% safe during update.
            </span>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              disabled={updating}
              onClick={handleUpdate}
              className="w-full h-[48px] px-6 rounded-full bg-gradient-to-b from-[#FF2530] via-[#E50914] to-[#9E050D] hover:brightness-110 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(229,9,20,0.4)] cursor-pointer transition-all disabled:opacity-70"
            >
              {updating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating safely...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Update Now</span>
                </>
              )}
            </button>

            {!updateInfo?.forceReload && !updating && (
              <button
                type="button"
                onClick={onLater}
                className="h-9 text-xs font-bold text-slate-500 hover:text-[#0A0A0C] cursor-pointer"
              >
                Remind me later
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
