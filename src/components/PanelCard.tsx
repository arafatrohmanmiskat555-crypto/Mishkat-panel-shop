import {
  BadgeCheck,
  Ban,
  CheckCircle2,
  Flame,
  FolderDown,
  PackageX,
  RefreshCw,
  ShoppingCart,
  Wrench,
  XCircle,
  Zap,
} from 'lucide-react';
import { PANEL_STATUS_META, type Panel } from '../types';
import { formatBDT } from '../utils/format';
import { ImageWithFallback } from './ImageWithFallback';

interface Props {
  panel: Panel;
  onBuyNow: (panel: Panel) => void;
  onOpenSetup: (panel: Panel) => void;
}

export function PanelCard({ panel, onBuyNow, onOpenSetup }: Props) {
  const statusMeta = PANEL_STATUS_META[panel.status] || PANEL_STATUS_META.available;
  const isLocked = !statusMeta.canBuy;
  const isOutOfStock = panel.status === 'available' && panel.totalAvailableStock <= 0;
  const showVerified = panel.verified !== false;

  const RibbonIcon =
    panel.status === 'maintenance'
      ? Wrench
      : panel.status === 'updating'
        ? RefreshCw
        : panel.status === 'unavailable'
          ? Ban
          : isOutOfStock
            ? Flame
            : null;

  return (
    <article className="relative flex items-stretch gap-3 p-2.5 sm:p-3 rounded-[20px] bg-white border-[1.5px] border-[#E50914]/55 shadow-[0_6px_18px_rgba(15,23,42,0.08)] overflow-hidden">
      {/* Subtle Red & Black Diagonal Corner Accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-6 -right-6 w-20 h-16 bg-gradient-to-bl from-[#0A0A0C] via-[#991B1B] to-[#E50914] rotate-[28deg] opacity-90"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-5 -left-5 w-14 h-12 bg-gradient-to-tr from-[#E50914] via-[#0A0A0C] to-transparent rotate-[25deg] opacity-85"
      />

      {/* Left: Square Product Image with Ribbon */}
      <div className="relative w-[124px] sm:w-[140px] aspect-square rounded-2xl bg-[#0A0A0C] border-2 border-[#0A0A0C]/10 overflow-hidden shrink-0 shadow-sm z-10">
        <ImageWithFallback
          src={panel.imageUrl || panel.logoUrl}
          alt={panel.name}
          fallbackLabel={panel.name}
          className="w-full h-full object-cover block"
        />

        {(isLocked || isOutOfStock) && (
          <div className="absolute top-0 left-0 px-2.5 py-1 rounded-br-xl bg-[#E50914] text-white inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-black uppercase tracking-wider shadow-md">
            {RibbonIcon && <RibbonIcon className="w-3 h-3 shrink-0" />}
            <span className="whitespace-nowrap">
              {isLocked ? statusMeta.shortLabel : 'OUT OF STOCK'}
            </span>
          </div>
        )}
      </div>

      {/* Right: Product Info & Stacked Actions */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col justify-between gap-1.5 py-0.5">
        <div className="space-y-1.5 min-w-0 pr-3">
          {/* Bold Product Title */}
          <h3 className="font-sans text-[15px] sm:text-base font-black text-[#0A0A0C] uppercase tracking-tight leading-tight truncate">
            {panel.name}
          </h3>

          {/* Verified Badge + Price Pill */}
          <div className="flex flex-wrap items-center gap-1.5">
            {showVerified && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] sm:text-[11px] font-bold whitespace-nowrap">
                <BadgeCheck className="w-3 h-3 shrink-0 text-emerald-600" />
                Verified
              </span>
            )}
            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[#0A0A0C] text-[10px] sm:text-[11px] font-mono font-extrabold tabular-nums whitespace-nowrap">
              <Zap className="w-3 h-3 text-[#E50914] fill-[#E50914] shrink-0" />
              {panel.minPrice > 0 ? formatBDT(panel.minPrice) : '৳0'}
            </span>
          </div>

          {/* Availability Status */}
          <div className="text-[11px] font-bold leading-tight">
            {isLocked ? (
              <span className={`inline-flex items-center gap-1 ${statusMeta.colorClass}`}>
                <PackageX className="w-3.5 h-3.5 shrink-0" />
                {statusMeta.shortLabel}
              </span>
            ) : isOutOfStock ? (
              <span className="inline-flex items-center gap-1 text-[#E50914]">
                <XCircle className="w-3.5 h-3.5 fill-[#E50914] text-white shrink-0" />
                Out of Stock
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-emerald-600 tabular-nums">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                In Stock · {panel.totalAvailableStock}{' '}
                {panel.totalAvailableStock === 1 ? 'key' : 'keys'}
              </span>
            )}
          </div>
        </div>

        {/* Stacked Buttons: File & Setup ABOVE Buy Now */}
        <div className="space-y-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => onOpenSetup(panel)}
            className="w-full h-[34px] sm:h-[36px] px-3 rounded-xl bg-[#0A0A0C] hover:bg-[#1E293B] text-white text-[11px] sm:text-xs font-bold tracking-wide inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm transition-colors"
          >
            <FolderDown className="w-3.5 h-3.5 shrink-0" />
            <span>File &amp; Setup</span>
          </button>

          <button
            type="button"
            onClick={() => onBuyNow(panel)}
            className={`w-full h-[36px] sm:h-[38px] px-3 rounded-xl text-[11px] sm:text-xs font-extrabold uppercase tracking-wide inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
              isLocked || isOutOfStock
                ? 'bg-[#E5E7EB] hover:bg-slate-300 text-slate-600 border border-slate-300'
                : 'bg-gradient-to-b from-[#FF1E27] to-[#C40812] hover:brightness-110 text-white shadow-sm shadow-[#E50914]/30'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isLocked ? statusMeta.shortLabel : isOutOfStock ? 'OUT OF STOCK' : 'Buy Now'}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
