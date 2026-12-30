import {
  BadgeCheck,
  Ban,
  FolderDown,
  PackageX,
  RefreshCw,
  ShoppingCart,
  Wrench,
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

  const StatusIcon =
    panel.status === 'maintenance'
      ? Wrench
      : panel.status === 'updating'
        ? RefreshCw
        : panel.status === 'unavailable'
          ? Ban
          : isOutOfStock
            ? PackageX
            : null;

  return (
    <article className="flex flex-col h-full bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
      {/* Fixed Square Product Image */}
      <div className="relative aspect-square w-full bg-slate-100 overflow-hidden shrink-0">
        <ImageWithFallback
          src={panel.imageUrl || panel.logoUrl}
          alt={panel.name}
          fallbackLabel={panel.name}
          className="w-full h-full object-cover block"
        />

        {(isLocked || isOutOfStock) && (
          <div className="absolute inset-x-0 bottom-0 p-1.5 bg-[#0F172A]/90 text-white flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wide">
            {StatusIcon && <StatusIcon className="w-3 h-3 shrink-0 text-amber-300" />}
            <span className="truncate">
              {isLocked ? statusMeta.shortLabel : 'OUT OF STOCK'}
            </span>
          </div>
        )}
      </div>

      {/* Stable Card Body */}
      <div className="flex-1 flex flex-col p-2.5 sm:p-3 gap-2">
        {/* Product Name Strip */}
        <div className="w-full rounded-lg bg-[#F3F4F6] px-2 py-1.5 text-center">
          <h3 className="text-xs sm:text-sm font-bold text-[#0F172A] uppercase tracking-tight leading-tight truncate font-sans">
            {panel.name}
          </h3>
        </div>

        {/* Verified Badge (only when Admin enabled) + Price Pill */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 min-h-[22px]">
          {showVerified && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] sm:text-[11px] font-semibold whitespace-nowrap">
              <BadgeCheck className="w-3 h-3 shrink-0 text-emerald-600" />
              Verified
            </span>
          )}
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] sm:text-[11px] font-mono font-bold tabular-nums whitespace-nowrap">
            {panel.minPrice > 0 ? formatBDT(panel.minPrice) : '৳0'}
          </span>
        </div>

        {/* Stock Status */}
        <div className="text-center text-[10px] sm:text-[11px] font-medium tabular-nums leading-tight min-h-[15px]">
          {isLocked ? (
            <span className={statusMeta.colorClass}>{statusMeta.label}</span>
          ) : isOutOfStock ? (
            <span className="text-rose-600 font-semibold">Out of Stock</span>
          ) : (
            <span className="text-slate-500">
              In Stock · {panel.totalAvailableStock}{' '}
              {panel.totalAvailableStock === 1 ? 'key' : 'keys'}
            </span>
          )}
        </div>

        {/* Actions pinned to bottom: File & Setup ABOVE Buy Now */}
        <div className="mt-auto space-y-1.5">
          <button
            type="button"
            onClick={() => onOpenSetup(panel)}
            className="w-full h-[36px] sm:h-[38px] px-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-[11px] sm:text-xs font-bold tracking-wide inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FolderDown className="w-3.5 h-3.5 shrink-0" />
            <span>File &amp; Setup</span>
          </button>

          <button
            type="button"
            onClick={() => onBuyNow(panel)}
            className={`w-full h-[38px] sm:h-[40px] px-2.5 rounded-xl text-[11px] sm:text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              isLocked || isOutOfStock
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
                : 'bg-[#E50914] hover:bg-[#C40812] text-white shadow-sm shadow-[#E50914]/20'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isLocked ? statusMeta.shortLabel : isOutOfStock ? 'Out of Stock' : 'Buy Now'}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
