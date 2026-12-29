import { useMemo, useState } from 'react';
import { MessageCircle, Send, Users, X, Plus } from 'lucide-react';
import {
  type Category,
  type Panel,
  type StorefrontSettings,
} from '../types';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PanelCard } from '../components/PanelCard';

interface Props {
  settings: StorefrontSettings;
  categories: Category[];
  panels: Panel[];
  isAdmin: boolean;
  onBuyNow: (panel: Panel) => void;
  onGoToAdmin: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const REFERENCE_CHIPS = [
  { id: 'all', label: 'ALL', matchKeys: [] as string[] },
  { id: 'android', label: 'ANDROID', matchKeys: ['android'] },
  { id: 'iphone', label: 'IPHONE', matchKeys: ['iphone', 'ios'] },
  { id: 'root', label: 'ROOT', matchKeys: ['root'] },
  { id: 'non-root', label: 'NON ROOT', matchKeys: ['non-root', 'non root', 'nonroot'] },
  { id: 'premium', label: 'PREMIUM', matchKeys: ['premium', 'vip'] },
  { id: 'others', label: 'OTHERS', matchKeys: ['other', 'license', 'digital', 'service'] },
];

export function HomeView({
  settings,
  categories,
  panels,
  isAdmin,
  onBuyNow,
  onGoToAdmin,
  onToast,
}: Props) {
  const [selectedChip, setSelectedChip] = useState<string>('all');
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories],
  );

  // Build chip bar combining requested pills + any extra custom categories created by Admin
  const categoryChips = useMemo(() => {
    const base = [...REFERENCE_CHIPS];
    const extra: { id: string; label: string; matchKeys: string[]; categoryId?: string }[] = [];
    activeCategories.forEach((c) => {
      const lower = c.name.toLowerCase();
      const matched = base.some(
        (b) =>
          b.id !== 'all' &&
          b.matchKeys.some((k) => {
            if (k === 'root') return lower.includes('root') && !lower.includes('non');
            return lower.includes(k);
          }),
      );
      if (!matched) {
        extra.push({
          id: `cat:${c.id}`,
          label: c.name.toUpperCase(),
          matchKeys: [],
          categoryId: c.id,
        });
      }
    });
    return [...base, ...extra];
  }, [activeCategories]);

  const filteredPanels = useMemo(() => {
    if (selectedChip === 'all') return panels;
    if (selectedChip.startsWith('cat:')) {
      const catId = selectedChip.slice(4);
      return panels.filter((p) => p.categoryId === catId);
    }
    return panels.filter((p) => {
      const name = p.categoryName.toLowerCase();
      if (selectedChip === 'root') return name.includes('root') && !name.includes('non');
      if (selectedChip === 'non-root')
        return name.includes('non root') || name.includes('non-root') || name.includes('nonroot');
      if (selectedChip === 'android') return name.includes('android');
      if (selectedChip === 'iphone') return name.includes('iphone') || name.includes('ios');
      if (selectedChip === 'premium') return name.includes('premium') || name.includes('vip');
      if (selectedChip === 'others') {
        const isKnown =
          name.includes('android') ||
          name.includes('iphone') ||
          name.includes('ios') ||
          name.includes('root') ||
          name.includes('premium') ||
          name.includes('vip');
        return !isKnown;
      }
      return true;
    });
  }, [panels, selectedChip]);

  const handleSupportClick = (label: string, url?: string) => {
    const clean = (url || settings.supportLink || '').trim();
    if (!clean) {
      onToast(
        'info',
        `${label} link is not set yet. Admin can add it under Admin Dashboard → Branding.`,
      );
      return;
    }
    window.open(clean, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4 sm:space-y-5 pb-6">
      {/* 1. Rounded Notice Board (Exact reference style: Dark Navy NOTICE tab + scrolling text + dismiss X) */}
      {settings.noticeEnabled && settings.noticeBoard && !noticeDismissed && (
        <div className="flex items-center rounded-full bg-white border border-slate-200 shadow-sm overflow-hidden h-11 sm:h-12">
          <div className="h-full px-3.5 sm:px-5 bg-[#0F172A] text-white flex items-center gap-2 shrink-0 rounded-r-lg">
            <span className="w-2 h-2 rounded-full bg-white shrink-0" aria-hidden="true" />
            <span className="text-[11px] sm:text-xs font-bold tracking-wider uppercase whitespace-nowrap">
              NOTICE
            </span>
          </div>

          <div className="flex-1 overflow-hidden px-3">
            <div className="animate-notice-marquee text-xs sm:text-sm font-medium text-[#0F172A]">
              <span className="pr-12">{settings.noticeBoard}</span>
              <span className="pr-12" aria-hidden="true">
                {settings.noticeBoard}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setNoticeDismissed(true)}
            aria-label="Dismiss notice"
            className="w-8 h-8 mr-1.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. Pure Original Banner — STRICT RULE: Zero text overlay, zero badges, zero buttons, zero scrim */}
      <section className="rounded-2xl overflow-hidden shadow-md shadow-slate-900/10 border border-slate-200/80 bg-[#070709]">
        <ImageWithFallback
          src={settings.bannerUrl}
          alt={`${settings.shopName} Banner`}
          className="w-full h-auto block"
        />
      </section>

      {/* 3. Three Dark Navy Support Buttons (Exact reference layout: circular white icon + micro label + bold label) */}
      <section className="grid grid-cols-3 gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => handleSupportClick('Telegram Support', settings.telegramSupportUrl)}
          className="min-h-[58px] sm:min-h-[64px] px-2.5 sm:px-4 py-2 rounded-2xl bg-[#0F172A] hover:bg-[#1E293B] text-white shadow-sm flex items-center gap-2 sm:gap-3 transition-colors cursor-pointer text-left overflow-hidden"
        >
          <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white text-[#0F172A] flex items-center justify-center shrink-0">
            <Send className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block text-[9px] sm:text-[10px] font-semibold tracking-wider uppercase text-slate-300 truncate">
              SUPPORT
            </span>
            <span className="block text-[11px] sm:text-sm font-bold text-white truncate">
              Telegram
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleSupportClick('Telegram Group', settings.telegramGroupUrl)}
          className="min-h-[58px] sm:min-h-[64px] px-2.5 sm:px-4 py-2 rounded-2xl bg-[#0F172A] hover:bg-[#1E293B] text-white shadow-sm flex items-center gap-2 sm:gap-3 transition-colors cursor-pointer text-left overflow-hidden"
        >
          <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white text-[#0F172A] flex items-center justify-center shrink-0">
            <Users className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block text-[9px] sm:text-[10px] font-semibold tracking-wider uppercase text-slate-300 truncate">
              GROUP
            </span>
            <span className="block text-[11px] sm:text-sm font-bold text-white truncate">
              Join Group
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleSupportClick('WhatsApp Support', settings.whatsappSupportUrl)}
          className="min-h-[58px] sm:min-h-[64px] px-2.5 sm:px-4 py-2 rounded-2xl bg-[#0F172A] hover:bg-[#1E293B] text-white shadow-sm flex items-center gap-2 sm:gap-3 transition-colors cursor-pointer text-left overflow-hidden"
        >
          <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white text-emerald-600 flex items-center justify-center shrink-0">
            <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block text-[9px] sm:text-[10px] font-semibold tracking-wider uppercase text-slate-300 truncate">
              WHATSAPP
            </span>
            <span className="block text-[11px] sm:text-sm font-bold text-white truncate">
              Support
            </span>
          </span>
        </button>
      </section>

      {/* 4. Rounded Category Navigation Buttons */}
      <section aria-label="Product categories" className="pt-1">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {categoryChips.map((chip) => {
            const active = selectedChip === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setSelectedChip(chip.id)}
                className={`min-h-[40px] px-5 rounded-full text-xs sm:text-sm font-bold tracking-wide uppercase whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#E50914] text-white shadow-md shadow-[#E50914]/25'
                    : 'bg-white text-[#0F172A] border border-slate-300 hover:border-[#E50914]/60 hover:text-[#E50914]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Centered Section Heading matching Reference Screenshot */}
      <section className="space-y-4 sm:space-y-5 pt-1">
        <div className="flex flex-col items-center justify-center text-center gap-2">
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight font-sans">
            সব প্রোডাক্ট
          </h1>
          <span className="w-16 h-1 rounded-full bg-[#E50914]" aria-hidden="true" />
        </div>

        {/* Product Grid or Clean Empty State */}
        {filteredPanels.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm px-6 py-12 text-center space-y-3">
            <ImageWithFallback
              src={settings.logoUrl}
              alt={settings.shopName}
              className="w-16 h-16 rounded-2xl object-cover mx-auto border border-slate-200 shadow-sm"
            />
            <h2 className="text-xl font-bold text-[#0F172A]">
              {panels.length === 0 ? 'No Panels Added Yet' : 'No Products in This Category'}
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              {panels.length === 0
                ? 'Admin can add panels, upload images, set custom hourly/daily prices, and stock license keys from the Admin Dashboard.'
                : 'Select ALL or another category to browse available panels.'}
            </p>
            {isAdmin && panels.length === 0 && (
              <button
                type="button"
                onClick={onGoToAdmin}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-semibold transition-colors cursor-pointer mt-2 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Open Admin Dashboard
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {filteredPanels.map((panel) => (
              <PanelCard key={panel.id} panel={panel} onBuyNow={onBuyNow} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
