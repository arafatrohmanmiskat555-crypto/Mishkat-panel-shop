import {
  ChevronRight,
  Crown,
  Gamepad2,
  Heart,
  MessageCircle,
  Send,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { type StorefrontSettings } from '../types';
import { ImageWithFallback } from './ImageWithFallback';

interface Props {
  open: boolean;
  settings: StorefrontSettings;
  onClose: () => void;
  onSupportClick: (label: string, url?: string) => void;
}

export function WelcomeModal({ open, settings, onClose, onSupportClick }: Props) {
  if (!open) return null;

  const shopWords = (settings.shopName || 'MISHKAT PANEL SHOP').trim().split(/\s+/);
  const firstWord = shopWords[0] || 'MISHKAT';
  const restWords = shopWords.slice(1).join(' ') || 'PANEL SHOP';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Welcome to ${settings.shopName}`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[412px] rounded-[28px] bg-white border-[2.5px] border-[#E50914] shadow-[0_28px_70px_rgba(0,0,0,0.55)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sharp Angular Red + Black Corner Speed Slashes (matching reference) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="pointer-events-none absolute top-0 left-0 w-24 h-24 z-0"
        >
          <polygon points="0,0 72,0 0,88" fill="#E50914" />
          <polygon points="0,0 44,0 0,58" fill="#0A0A0C" />
          <polygon points="62,0 82,0 0,104 0,92" fill="#E50914" opacity="0.7" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="pointer-events-none absolute top-0 right-0 w-24 h-24 z-0"
        >
          <polygon points="120,0 48,0 120,88" fill="#E50914" />
          <polygon points="120,0 74,0 120,56" fill="#0A0A0C" />
          <polygon points="38,0 50,0 120,96 120,86" fill="#E50914" opacity="0.65" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 120 100"
          className="pointer-events-none absolute bottom-0 left-0 w-28 h-24 z-0"
        >
          <polygon points="0,100 0,24 92,100" fill="#E50914" />
          <polygon points="0,100 0,50 62,100" fill="#0A0A0C" />
          <polygon points="0,10 10,10 108,100 96,100" fill="#E50914" opacity="0.6" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 120 100"
          className="pointer-events-none absolute bottom-0 right-0 w-28 h-24 z-0"
        >
          <polygon points="120,100 120,24 28,100" fill="#E50914" />
          <polygon points="120,100 120,50 58,100" fill="#0A0A0C" />
          <polygon points="120,10 110,10 12,100 24,100" fill="#E50914" opacity="0.6" />
        </svg>

        {/* Top-right Black Circular Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close welcome popup"
          className="absolute top-2.5 right-2.5 z-30 w-10 h-10 rounded-full bg-[#0A0A0C] hover:bg-[#E50914] text-white border-2 border-white shadow-[0_4px_14px_rgba(0,0,0,0.45)] flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" strokeWidth={2.8} />
        </button>

        {/* Modal Content */}
        <div className="relative z-10 px-4 pt-4 pb-4 space-y-2.5 max-h-[92dvh] overflow-y-auto text-center">
          {/* Hero: Shop Logo + Bold Brand Lockup */}
          <div className="flex items-center justify-center gap-3 pt-1 px-2">
            <div className="relative shrink-0">
              <div className="w-[104px] h-[104px] sm:w-[116px] sm:h-[116px] rounded-[24px] overflow-hidden border-[3px] border-[#0A0A0C] shadow-[0_10px_24px_rgba(229,9,20,0.35)] bg-[#0A0A0C]">
                <ImageWithFallback
                  src={settings.logoUrl}
                  alt={settings.shopName}
                  className="w-full h-full object-cover block"
                />
              </div>
              <span className="pointer-events-none absolute -top-1 -left-1 w-6 h-6 rounded-tl-2xl border-t-[3px] border-l-[3px] border-[#E50914]" />
              <span className="pointer-events-none absolute -bottom-1 -right-1 w-6 h-6 rounded-br-2xl border-b-[3px] border-r-[3px] border-[#E50914]" />
            </div>

            <div className="flex flex-col items-center text-center min-w-0">
              <Crown
                className="w-10 h-8 text-[#E50914] fill-[#E50914] drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)] -mb-1 -rotate-6"
                aria-hidden="true"
              />
              <div className="font-display text-3xl sm:text-[34px] font-black italic uppercase tracking-tight leading-[0.88] text-[#0A0A0C] drop-shadow-[1px_2px_0_rgba(229,9,20,0.2)]">
                {firstWord}
              </div>
              <div className="font-display text-xl sm:text-[23px] font-black italic uppercase tracking-tight leading-[0.95] text-[#E50914] mt-0.5">
                {restWords}
              </div>
              <div className="mt-1.5 px-3 py-0.5 rounded-sm bg-[#0A0A0C] border border-[#E50914] text-white text-[9px] font-extrabold tracking-widest uppercase whitespace-nowrap -skew-x-12 shadow-sm">
                <span className="inline-block skew-x-12">Play ★ Buy ★ Enjoy</span>
              </div>
            </div>
          </div>

          {/* Slanted Brush Ribbon: Welcome to ♡ */}
          <div className="relative flex justify-center pt-0.5">
            <div className="relative inline-flex items-center gap-1.5 px-7 py-1.5 bg-gradient-to-r from-[#0A0A0C] via-[#E50914] to-[#0A0A0C] text-white font-display text-lg sm:text-xl font-black italic tracking-wide shadow-[0_6px_18px_rgba(229,9,20,0.4)] -skew-x-12 rounded-md border-y border-red-300/40">
              <span className="inline-flex items-center gap-1.5 skew-x-12">
                <span>Welcome to</span>
                <Heart className="w-4 h-4 stroke-white stroke-[2.5] fill-transparent" />
              </span>
            </div>
          </div>

          {/* Shop Name + Taglines */}
          <div className="space-y-1">
            <div className="w-full flex items-center justify-center gap-2">
              <span className="flex-1 max-w-[44px] h-[2.5px] rounded-full bg-gradient-to-r from-transparent via-[#E50914] to-[#0A0A0C]" />
              <h2 className="font-sans text-[22px] sm:text-[25px] font-black italic uppercase tracking-tight leading-none whitespace-nowrap">
                <span className="text-[#0A0A0C]">{firstWord} </span>
                <span className="text-[#E50914]">{restWords}</span>
              </h2>
              <span className="flex-1 max-w-[44px] h-[2.5px] rounded-full bg-gradient-to-l from-transparent via-[#E50914] to-[#0A0A0C]" />
            </div>

            <div className="flex items-center justify-center gap-2">
              <span className="w-8 h-[1.5px] bg-[#E50914] rounded-full" />
              <p className="text-[13px] font-extrabold italic text-[#0A0A0C]">
                Thanks for visiting our shop!
              </p>
              <span className="w-8 h-[1.5px] bg-[#E50914] rounded-full" />
            </div>

            <p className="text-[11px] font-bold italic text-slate-700 inline-flex items-center justify-center gap-1">
              <span>Play More • Buy More • Enjoy More</span>
              <Heart className="w-3.5 h-3.5 fill-[#E50914] text-[#E50914]" />
            </p>
          </div>

          {/* Dark Red-Bordered Gaming & Panel Banner */}
          <div className="relative rounded-2xl overflow-hidden border-2 border-[#E50914] shadow-[0_8px_20px_rgba(229,9,20,0.28)] bg-[#0A0A0C]">
            {settings.bannerUrl && (
              <ImageWithFallback
                src={settings.bannerUrl}
                alt={`${settings.shopName} Banner`}
                className="absolute inset-0 w-full h-full object-cover opacity-30 block"
              />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0A0A0C]/95 via-[#3B060A]/80 to-[#0A0A0C]/95"
            />
            <div className="relative z-10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-white">
              <div className="w-10 h-10 flex items-center justify-center shrink-0">
                <ShoppingCart className="w-8 h-8 text-white drop-shadow-[0_2px_6px_rgba(229,9,20,0.75)]" strokeWidth={2.2} />
              </div>

              <div className="min-w-0 flex-1 text-center leading-tight">
                <div className="text-[13px] sm:text-sm font-black italic tracking-tight truncate">
                  Premium <span className="text-[#FF1E27]">Gaming</span> &amp; Panel Shop
                </div>
                <div className="text-[10px] font-bold text-slate-100 tracking-wide mt-0.5">
                  <span className="text-[#FF1E27]">★ ★</span> Your Trusted Partner{' '}
                  <span className="text-[#FF1E27]">★ ★</span>
                </div>
              </div>

              <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                <Crown
                  className="absolute -top-0.5 -right-0.5 w-4 h-4 text-[#FF1E27] fill-[#FF1E27] rotate-12"
                  aria-hidden="true"
                />
                <Gamepad2 className="w-8 h-8 text-white -rotate-12 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]" strokeWidth={2} />
              </div>
            </div>
          </div>

          {/* Support Buttons: Telegram Support & WhatsApp Support */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onSupportClick('Telegram Support', settings.telegramSupportUrl)}
              className="h-[50px] px-2.5 rounded-full bg-gradient-to-b from-[#23232A] via-[#0B0B0E] to-[#050507] hover:brightness-110 border-2 border-[#E50914] text-white shadow-[0_6px_14px_rgba(0,0,0,0.3)] flex items-center justify-between gap-1.5 cursor-pointer transition-all"
            >
              <span className="w-8 h-8 rounded-full bg-[#229ED9] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Send className="w-4 h-4" />
              </span>
              <span className="text-[11px] sm:text-xs font-extrabold italic leading-tight text-center flex-1 min-w-0">
                Telegram
                <br />
                Support
              </span>
              <ChevronRight className="w-4 h-4 text-white shrink-0" strokeWidth={2.8} />
            </button>

            <button
              type="button"
              onClick={() => onSupportClick('WhatsApp Support', settings.whatsappSupportUrl)}
              className="h-[50px] px-2.5 rounded-full bg-gradient-to-b from-[#23232A] via-[#0B0B0E] to-[#050507] hover:brightness-110 border-2 border-[#E50914] text-white shadow-[0_6px_14px_rgba(0,0,0,0.3)] flex items-center justify-between gap-1.5 cursor-pointer transition-all"
            >
              <span className="w-8 h-8 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-sm">
                <MessageCircle className="w-4 h-4 fill-white text-[#25D366]" />
              </span>
              <span className="text-[11px] sm:text-xs font-extrabold italic leading-tight text-center flex-1 min-w-0">
                WhatsApp
                <br />
                Support
              </span>
              <ChevronRight className="w-4 h-4 text-white shrink-0" strokeWidth={2.8} />
            </button>
          </div>

          {/* Join Telegram Group */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => onSupportClick('Telegram Group', settings.telegramGroupUrl)}
              className="w-[82%] h-[44px] px-4 rounded-full bg-gradient-to-b from-[#23232A] via-[#0B0B0E] to-[#050507] hover:brightness-110 border-2 border-[#E50914] text-white shadow-[0_6px_14px_rgba(0,0,0,0.3)] flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <Users className="w-5 h-5 text-[#229ED9] fill-[#229ED9]/30 shrink-0" />
              <span className="text-xs sm:text-[13px] font-extrabold italic tracking-wide truncate">
                Join Telegram Group
              </span>
              <ChevronRight className="w-4 h-4 text-white shrink-0" strokeWidth={2.8} />
            </button>
          </div>

          {/* Continue to Shop Primary CTA with Flanking Mini Crowns */}
          <div className="flex items-center justify-center gap-2.5 pt-0.5">
            <Crown
              className="w-6 h-5 text-[#0A0A0C] fill-[#0A0A0C] shrink-0 -rotate-12"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-[50px] px-5 rounded-full bg-gradient-to-b from-[#FF2A34] via-[#E50914] to-[#9E050D] hover:brightness-110 text-white text-sm sm:text-base font-black italic tracking-wide shadow-[0_10px_22px_rgba(229,9,20,0.45)] border-[1.5px] border-red-200/80 flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <ShoppingCart className="w-5 h-5 shrink-0" strokeWidth={2.4} />
              <span>Continue to Shop</span>
              <ChevronRight className="w-5 h-5 shrink-0" strokeWidth={3} />
            </button>
            <Crown
              className="w-6 h-5 text-[#0A0A0C] fill-[#0A0A0C] shrink-0 rotate-12"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
