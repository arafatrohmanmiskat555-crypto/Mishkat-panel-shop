import { useMemo, useState } from 'react';
import { MessageCircle, Plus, Send, Users, X } from 'lucide-react';
import { type Category, type Panel, type StorefrontSettings } from '../types';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PanelCard } from '../components/PanelCard';

interface Props {
  settings: StorefrontSettings;
  categories: Category[];
  panels: Panel[];
  isAdmin: boolean;
  onBuyNow: (panel: Panel) => void;
  onOpenSetup: (panel: Panel) => void;
  onGoToAdmin: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const REFERENCE_CHIPS = [
  { id: 'all', label: 'ALL' },
  { id: 'android', label: 'ANDROID' },
  { id: 'iphone', label: 'IPHONE' },
  { id: 'root', label: 'ROOT' },
  { id: 'non-root', label: 'NON ROOT' },
  { id: 'premium', label: 'PREMIUM' },
  { id: 'others', label: 'OTHERS' },
];

function isNonRootText(text: string): boolean {
  return text.includes('non-root') || text.includes('non root') || text.includes('nonroot');
}

function getPanelCategoryNames(panel: Panel, catMap: Map<string, Category>): string[] {
  const ids = panel.categoryIds && panel.categoryIds.length > 0 ? panel.categoryIds : [panel.categoryId];
  const names: string[] = [];
  ids.forEach((cid) => {
    const found = catMap.get(cid);
    if (found) names.push(found.name.toLowerCase());
  });
  if (panel.categoryName) names.push(panel.categoryName.toLowerCase());
  return names;
}

function panelMatchesChip(panel: Panel, chipId: string, catMap: Map<string, Category>): boolean {
  if (chipId === 'all') return true;

  const ids = panel.categoryIds && panel.categoryIds.length > 0 ? panel.categoryIds : [panel.categoryId];
  if (chipId.startsWith('cat:')) {
    const targetId = chipId.slice(4);
    return ids.includes(targetId);
  }

  const names = getPanelCategoryNames(panel, catMap);
  const platforms = panel.platformTags || [];
  const roots = panel.rootTags || [];

  if (chipId === 'android') {
    if (platforms.includes('android')) return true;
    return platforms.length === 0 && names.some((n) => n.includes('android'));
  }

  if (chipId === 'iphone') {
    if (platforms.includes('iphone')) return true;
    return platforms.length === 0 && names.some((n) => n.includes('iphone') || n.includes('ios'));
  }

  if (chipId === 'root') {
    if (roots.includes('root')) return true;
    return roots.length === 0 && names.some((n) => n.includes('root') && !isNonRootText(n));
  }

  if (chipId === 'non-root') {
    if (roots.includes('non-root')) return true;
    return roots.length === 0 && names.some((n) => isNonRootText(n));
  }

  if (chipId === 'premium') {
    return names.some((n) => n.includes('premium') || n.includes('vip'));
  }

  if (chipId === 'others') {
    return names.some(
      (n) =>
        n.includes('other') ||
        n.includes('license') ||
        n.includes('digital') ||
        n.includes('service') ||
        (!n.includes('android') &&
          !n.includes('iphone') &&
          !n.includes('ios') &&
          !n.includes('root') &&
          !n.includes('premium') &&
          !n.includes('vip')),
    );
  }

  return true;
}

export function HomeView({
  settings,
  categories,
  panels,
  isAdmin,
  onBuyNow,
  onOpenSetup,
  onGoToAdmin,
  onToast,
}: Props) {
  const [selectedChip, setSelectedChip] = useState<string>('all');
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories],
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  // Combine standard platform/root/group pills with any custom categories created by Admin
  const categoryChips = useMemo(() => {
    const base = [...REFERENCE_CHIPS];
    const extra: { id: string; label: string }[] = [];
    activeCategories.forEach((c) => {
      const lower = c.name.toLowerCase();
      const isStandard =
        lower.includes('android') ||
        lower.includes('iphone') ||
        lower.includes('ios') ||
        lower.includes('root') ||
        lower.includes('premium') ||
        lower.includes('vip') ||
        lower.includes('license') ||
        lower.includes('digital') ||
        lower.includes('other');
      if (!isStandard) {
        extra.push({
          id: `cat:${c.id}`,
          label: c.name.toUpperCase(),
        });
      }
    });
    return [...base, ...extra];
  }, [activeCategories]);

  const filteredPanels = useMemo(
    () => panels.filter((p) => panelMatchesChip(p, selectedChip, categoryMap)),
    [panels, selectedChip, categoryMap],
  );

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
    <div className="space-y-3.5 sm:space-y-5 pb-6">
      {/* 1. Rounded Notice Board */}
      {settings.noticeEnabled && settings.noticeBoard && !noticeDismissed && (
        <div className="flex items-center rounded-full bg-white border border-slate-200 shadow-sm overflow-hidden h-11">
          <div className="h-full px-3.5 sm:px-5 bg-[#0F172A] text-white flex items-center gap-2 shrink-0 rounded-r-lg">
            <span className="w-2 h-2 rounded-full bg-white shrink-0" aria-hidden="true" />
            <span className="text-[11px] sm:text-xs font-bold tracking-wider uppercase whitespace-nowrap">
              NOTICE
            </span>
          </div>

          <div className="flex-1 overflow-hidden px-3 min-w-0">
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
            className="w-8 h-8 mr-1.5 rounded-full bg-[#0F172A] text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. Pure Original Banner — Fixed aspect ratio, zero overlays */}
      <section className="rounded-2xl overflow-hidden shadow-sm border border-slate-200/80 bg-[#070709] aspect-[2/1] w-full">
        <ImageWithFallback
          src={settings.bannerUrl}
          alt={`${settings.shopName} Banner`}
          className="w-full h-full object-cover block"
        />
      </section>

      {/* 3. Three Dark Navy Support Buttons */}
      <section className="grid grid-cols-3 gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => handleSupportClick('Telegram Support', settings.telegramSupportUrl)}
          className="h-[58px] sm:h-[64px] px-2 sm:px-4 rounded-2xl bg-[#0F172A] text-white shadow-sm flex items-center gap-2 sm:gap-3 cursor-pointer text-left overflow-hidden"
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
          className="h-[58px] sm:h-[64px] px-2 sm:px-4 rounded-2xl bg-[#0F172A] text-white shadow-sm flex items-center gap-2 sm:gap-3 cursor-pointer text-left overflow-hidden"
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
          className="h-[58px] sm:h-[64px] px-2 sm:px-4 rounded-2xl bg-[#0F172A] text-white shadow-sm flex items-center gap-2 sm:gap-3 cursor-pointer text-left overflow-hidden"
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

      {/* 4. Accurate Multi-Category & Compatibility Filter Pills */}
      <section aria-label="Product categories" className="pt-0.5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {categoryChips.map((chip) => {
            const active = selectedChip === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setSelectedChip(chip.id)}
                className={`h-[38px] px-4 rounded-full text-xs font-bold tracking-wide uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#E50914] text-white shadow-sm'
                    : 'bg-white text-[#0F172A] border border-slate-300'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Centered Section Heading */}
      <section className="space-y-4 pt-1">
        <div className="flex flex-col items-center justify-center text-center gap-1.5">
          <svg viewBox="0 0 24 24" className="w-6 h-6 text-[#E50914] fill-[#E50914]" aria-hidden="true">
            <path d="M2 18L4 7l5.5 4.5L12 5l2.5 6.5L20 7l2 11H2zm2 2h16v2H4v-2z" />
          </svg>
          <div className="flex items-center justify-center gap-2.5 w-full">
            <span className="h-[3px] w-10 rounded-full bg-gradient-to-r from-transparent to-[#E50914]" aria-hidden="true" />
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight font-sans">
              সব প্রোডাক্ট
            </h1>
            <span className="h-[3px] w-10 rounded-full bg-gradient-to-l from-transparent to-[#E50914]" aria-hidden="true" />
          </div>
        </div>

        {/* Product Grid */}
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
                ? 'Admin can add panels, configure multiple categories & compatibility tags, upload setup files, and set custom prices from the Admin Dashboard.'
                : 'Select ALL or another category to browse available panels.'}
            </p>
            {isAdmin && panels.length === 0 && (
              <button
                type="button"
                onClick={onGoToAdmin}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-[#E50914] text-white text-sm font-semibold cursor-pointer mt-2 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Open Admin Dashboard
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 items-stretch">
            {filteredPanels.map((panel) => (
              <PanelCard
                key={panel.id}
                panel={panel}
                onBuyNow={onBuyNow}
                onOpenSetup={onOpenSetup}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
