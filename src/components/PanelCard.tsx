import { BadgeCheck, ShoppingCart, Wrench, RefreshCw, Ban, PackageX } from 'lucide-react';
import { PANEL_STATUS_META, type Panel } from '../types';
import { formatBDT } from '../utils/format';
import { ImageWithFallback } from './ImageWithFallback';

interface Props {
  panel: Panel;
  onBuyNow: (panel: Panel) => void;
}

export function PanelCard({ panel, onBuyNow }: Props) {
  const statusMeta = PANEL_STATUS_META[panel.status] || PANEL_STATUS_META.available;
  const isLocked = !statusMeta.canBuy;
  const isOutOfStock = panel.status === 'available' && panel.totalAvailableStock <= 0;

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
    <article className="flex flex-col bg-white border border-slate-200 hover:border-[#E50914]/45 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-200">
      {/* Product Image */}
      <div className="relative aspect-square bg-slate-100 overflow-hidden">
        <ImageWithFallback
          src={panel.imageUrl || panel.logoUrl}
          alt={panel.name}
          fallbackLabel={panel.name}
          className="w-full h-full object-cover"
        />

        {(isLocked || isOutOfStock) && (
          <div className="absolute inset-x-0 bottom-0 p-1.5 bg-[#0F172A]/88 text-white flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wide">
            {StatusIcon && <StatusIcon className="w-3 h-3 shrink-0 text-amber-300" />}
            <span className="truncate">
              {isLocked ? statusMeta.shortLabel : 'OUT OF STOCK'}
            </span>
          </div>
        )}
      </div>

      {/* Card Body matching Reference Structure */}
      <div className="flex-1 flex flex-col p-2.5 sm:p-3 gap-2">
        {/* Product Name Strip */}
        <div className="w-full rounded-lg bg-[#F3F4F6] px-2 py-1.5 text-center">
          <h3 className="text-xs sm:text-sm font-bold text-[#0F172A] uppercase tracking-tight leading-tight truncate font-sans">
            {panel.name}
          </h3>
        </div>

        {/* Verified + Price Row */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] sm:text-[11px] font-semibold whitespace-nowrap">
            <BadgeCheck className="w-3 h-3 shrink-0 text-emerald-600" />
            Verified
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] sm:text-[11px] font-mono font-bold tabular-nums whitespace-nowrap">
            {panel.minPrice > 0 ? formatBDT(panel.minPrice) : '৳0'}
          </span>
        </div>

        {/* Stock Status */}
        <div className="text-center text-[10px] sm:text-[11px] font-medium tabular-nums leading-tight">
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

        {/* Buy Now CTA */}
        <button
          type="button"
          onClick={() => onBuyNow(panel)}
          className={`mt-auto w-full min-h-[38px] sm:min-h-[42px] px-3 rounded-xl text-[11px] sm:text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            isLocked || isOutOfStock
              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
              : 'bg-[#E50914] hover:bg-[#C40812] text-white shadow-sm shadow-[#E50914]/20'
          }`}
        >
          <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
          {isLocked ? statusMeta.shortLabel : isOutOfStock ? 'Out of Stock' : 'Buy Now'}
        </button>
      </div>
    </article>
  );
}
