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
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Welcome to ${settings.shopName}`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[410px] rounded-[28px] bg-white border-[2.5px] border-[#E50914] shadow-[0_24px_60px_rgba(0,0,0,0.45)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Red + Black Geometric Corner Accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -left-10 w-28 h-28 bg-gradient-to-br from-[#0A0A0C] via-[#991B1B] to-[#E50914] rotate-45 opacity-90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 bg-gradient-to-bl from-[#0A0A0C] via-[#E50914] to-transparent rotate-12 opacity-90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -left-10 w-24 h-24 bg-gradient-to-tr from-[#E50914] via-[#0A0A0C] to-transparent rotate-12 opacity-90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -right-10 w-24 h-24 bg-gradient-to-tl from-[#E50914] via-[#0A0A0C] to-transparent -rotate-12 opacity-90"
        />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close welcome popup"
          className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-[#0A0A0C] hover:bg-[#E50914] text-white border-2 border-white shadow-md flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" strokeWidth={2.5} />
        </button>

        {/* Scrollable Content */}
        <div className="relative z-10 p-4 sm:p-5 space-y-3.5 max-h-[90dvh] overflow-y-auto text-center">
          {/* Logo Hero */}
          <div className="pt-1 flex flex-col items-center">
            <div className="relative">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl overflow-hidden border-[3px] border-[#0A0A0C] shadow-[0_10px_25px_rgba(229,9,20,0.3)] bg-[#0A0A0C]">
                <ImageWithFallback
                  src={settings.logoUrl}
                  alt={settings.shopName}
                  className="w-full h-full object-cover block"
                />
              </div>
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-[#E50914] text-white border-2 border-white shadow-md flex items-center justify-center">
                <Crown className="w-3.5 h-3.5 fill-current" />
              </span>
            </div>

            {/* Welcome Ribbon */}
            <div className="mt-3.5 inline-flex items-center gap-1.5 px-5 py-1 rounded-full bg-gradient-to-r from-[#0A0A0C] via-[#E50914] to-[#0A0A0C] text-white text-sm font-extrabold tracking-wide shadow-md">
              <span>Welcome to</span>
              <Heart className="w-3.5 h-3.5 fill-white text-white" />
            </div>

            {/* Shop Name with Rules */}
            <div className="mt-2 w-full flex items-center justify-center gap-2">
              <span className="h-[2px] flex-1 max-w-[36px] bg-gradient-to-r from-transparent to-[#E50914]" />
              <h2 className="font-display text-2xl sm:text-[26px] font-black italic tracking-wide uppercase leading-none">
                <span className="text-[#0A0A0C]">{firstWord} </span>
                <span className="text-[#E50914]">{restWords}</span>
              </h2>
              <span className="h-[2px] flex-1 max-w-[36px] bg-gradient-to-l from-transparent to-[#E50914]" />
            </div>

            <p className="mt-1.5 text-xs font-extrabold italic text-[#0A0A0C]">
              Thanks for visiting our shop!
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-slate-600 inline-flex items-center gap-1">
              <span>Play More · Buy More · Enjoy More</span>
              <Heart className="w-3 h-3 fill-[#E50914] text-[#E50914]" />
            </p>
          </div>

          {/* Shop Banner Preview */}
          <div className="rounded-2xl overflow-hidden border-2 border-[#E50914] shadow-md bg-[#0A0A0C]">
            <div className="aspect-[2.4/1] w-full overflow-hidden">
              <ImageWithFallback
                src={settings.bannerUrl}
                alt={`${settings.shopName} Banner`}
                className="w-full h-full object-cover block"
              />
            </div>
            <div className="px-3 py-1.5 bg-gradient-to-r from-[#0A0A0C] via-[#1C0A0D] to-[#0A0A0C] flex items-center justify-between gap-2 text-white">
              <ShoppingCart className="w-4 h-4 text-[#E50914] shrink-0" />
              <div className="min-w-0 leading-tight">
                <span className="block text-[11px] font-extrabold italic truncate">
                  Premium <span className="text-[#FF2E38]">Gaming</span> &amp; Panel Shop
                </span>
                <span className="block text-[9px] font-semibold text-slate-300 tracking-wide">
                  ★ Your Trusted Partner ★
                </span>
              </div>
              <Gamepad2 className="w-4 h-4 text-[#E50914] shrink-0" />
            </div>
          </div>

          {/* Support Buttons (Telegram & WhatsApp) */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSupportClick('Telegram Support', settings.telegramSupportUrl)}
              className="h-[46px] px-2.5 rounded-full bg-gradient-to-b from-[#1E1E24] to-[#070709] hover:from-[#2A2A32] hover:to-[#0A0A0C] border-[1.5px] border-[#E50914] text-white shadow-md flex items-center justify-between gap-1.5 cursor-pointer transition-all"
            >
              <span className="w-7 h-7 rounded-full bg-[#229ED9] text-white flex items-center justify-center shrink-0">
                <Send className="w-3.5 h-3.5" />
              </span>
              <span className="text-[11px] font-extrabold leading-tight text-left min-w-0 truncate">
                Telegram<br />Support
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onSupportClick('WhatsApp Support', settings.whatsappSupportUrl)}
              className="h-[46px] px-2.5 rounded-full bg-gradient-to-b from-[#1E1E24] to-[#070709] hover:from-[#2A2A32] hover:to-[#0A0A0C] border-[1.5px] border-[#E50914] text-white shadow-md flex items-center justify-between gap-1.5 cursor-pointer transition-all"
            >
              <span className="w-7 h-7 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0">
                <MessageCircle className="w-3.5 h-3.5" />
              </span>
              <span className="text-[11px] font-extrabold leading-tight text-left min-w-0 truncate">
                WhatsApp<br />Support
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            </button>
          </div>

          {/* Join Telegram Group */}
          <button
            type="button"
            onClick={() => onSupportClick('Telegram Group', settings.telegramGroupUrl)}
            className="w-full h-[44px] px-4 rounded-full bg-gradient-to-b from-[#1E1E24] to-[#070709] hover:from-[#2A2A32] hover:to-[#0A0A0C] border-[1.5px] border-[#E50914] text-white shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <Users className="w-4 h-4 text-[#229ED9] shrink-0" />
            <span className="text-xs font-extrabold tracking-wide">Join Telegram Group</span>
            <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
          </button>

          {/* Primary Continue to Shop CTA */}
          <div className="pt-0.5 flex items-center justify-center gap-2">
            <Crown className="w-4 h-4 text-[#0A0A0C] fill-current opacity-80 shrink-0 hidden sm:block" />
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-[48px] px-6 rounded-full bg-gradient-to-b from-[#FF1E27] via-[#E50914] to-[#A5050E] hover:brightness-110 text-white text-sm font-black italic tracking-wide shadow-[0_8px_20px_rgba(229,9,20,0.4)] border border-red-300/60 flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <ShoppingCart className="w-4 h-4 shrink-0" />
              <span>Continue to Shop</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
            <Crown className="w-4 h-4 text-[#0A0A0C] fill-current opacity-80 shrink-0 hidden sm:block" />
          </div>
        </div>
      </div>
    </div>
  );
}
