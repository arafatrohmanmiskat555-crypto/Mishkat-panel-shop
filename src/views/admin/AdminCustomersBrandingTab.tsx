import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Loader2, Megaphone, Plus, Trash2, Upload } from 'lucide-react';
import {
  adjustUserWallet,
  createAnnouncement,
  deleteAnnouncement,
  deletePaymentMethod,
  saveStorefrontSettings,
  toggleUserBlocked,
  upsertPaymentMethod,
} from '../../services/shopService';
import {
  type AnnouncementRecord,
  type AnnouncementType,
  type PaymentAccountType,
  type PaymentMethod,
  type StorefrontSettings,
  type UserProfile,
} from '../../types';
import { compressImageFile, extractFriendlyError, formatBDT, formatDateTime } from '../../utils/format';
import { ImageWithFallback } from '../../components/ImageWithFallback';

interface Props {
  mode: 'customers' | 'branding';
  users: UserProfile[];
  settings: StorefrontSettings;
  paymentMethods: PaymentMethod[];
  announcements: AnnouncementRecord[];
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function AdminCustomersBrandingTab({
  mode,
  users,
  settings,
  paymentMethods,
  announcements,
  onRefresh,
  onToast,
}: Props) {
  // Customers wallet inline form state
  const [adjustUid, setAdjustUid] = useState<string | null>(null);
  const [adjustType, setAdjustType] = useState<'admin_credit' | 'admin_debit'>('admin_credit');
  const [adjustAmt, setAdjustAmt] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustBusy, setAdjustBusy] = useState(false);

  // Branding state
  const [shopName, setShopName] = useState(settings.shopName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const [bannerUrl, setBannerUrl] = useState(settings.bannerUrl);
  const [noticeBoard, setNoticeBoard] = useState(settings.noticeBoard);
  const [noticeEnabled, setNoticeEnabled] = useState(settings.noticeEnabled);
  const [supportLabel, setSupportLabel] = useState(settings.supportLabel || '');
  const [supportLink, setSupportLink] = useState(settings.supportLink || '');
  const [telegramSupportUrl, setTelegramSupportUrl] = useState(settings.telegramSupportUrl || '');
  const [telegramGroupUrl, setTelegramGroupUrl] = useState(settings.telegramGroupUrl || '');
  const [whatsappSupportUrl, setWhatsappSupportUrl] = useState(settings.whatsappSupportUrl || '');
  const [savingBrand, setSavingBrand] = useState(false);

  useEffect(() => {
    setShopName(settings.shopName);
    setTagline(settings.tagline);
    setLogoUrl(settings.logoUrl);
    setBannerUrl(settings.bannerUrl);
    setNoticeBoard(settings.noticeBoard);
    setNoticeEnabled(settings.noticeEnabled);
    setSupportLabel(settings.supportLabel || '');
    setSupportLink(settings.supportLink || '');
    setTelegramSupportUrl(settings.telegramSupportUrl || '');
    setTelegramGroupUrl(settings.telegramGroupUrl || '');
    setWhatsappSupportUrl(settings.whatsappSupportUrl || '');
  }, [settings]);

  // Payment method editor state
  const [pmName, setPmName] = useState('');
  const [pmNumber, setPmNumber] = useState('');
  const [pmType, setPmType] = useState<PaymentAccountType>('Personal');
  const [pmInstructions, setPmInstructions] = useState('');
  const [pmColor, setPmColor] = useState('#E2136E');
  const [savingPm, setSavingPm] = useState(false);

  // Announcement state
  const [annType, setAnnType] = useState<AnnouncementType>('offer');
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [savingAnn, setSavingAnn] = useState(false);

  const handleAdjustWallet = async (e: FormEvent) => {
    e.preventDefault();
    if (!adjustUid) return;
    setAdjustBusy(true);
    try {
      await adjustUserWallet(adjustUid, adjustType, Number(adjustAmt), adjustReason);
      onToast('success', 'Customer wallet updated.');
      setAdjustUid(null);
      setAdjustAmt('');
      setAdjustReason('');
      await onRefresh();
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setAdjustBusy(false);
    }
  };

  const handleBrandImage = async (e: ChangeEvent<HTMLInputElement>, target: 'logo' | 'banner') => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url =
        target === 'logo'
          ? await compressImageFile(file, 360, 360, 0.8)
          : await compressImageFile(file, 1024, 520, 0.72);
      if (target === 'logo') setLogoUrl(url);
      else setBannerUrl(url);
      onToast('success', `${target === 'logo' ? 'Logo' : 'Banner'} loaded — click Save Branding.`);
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveBranding = async (e: FormEvent) => {
    e.preventDefault();
    setSavingBrand(true);
    try {
      await saveStorefrontSettings({
        shopName,
        tagline,
        logoUrl,
        bannerUrl,
        noticeBoard,
        noticeEnabled,
        supportLabel,
        supportLink,
        telegramSupportUrl,
        telegramGroupUrl,
        whatsappSupportUrl,
        autoDeliverEnabled: settings.autoDeliverEnabled !== false,
      });
      onToast('success', 'Storefront branding, support links & notice board saved!');
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setSavingBrand(false);
    }
  };

  const handleAddPayment = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPm(true);
    try {
      await upsertPaymentMethod(null, {
        name: pmName,
        accountNumber: pmNumber,
        accountType: pmType,
        instructions: pmInstructions || 'Send Money and submit your Sender Number and TrxID.',
        accentColor: pmColor,
        isEnabled: true,
        sortOrder: paymentMethods.length + 1,
      });
      setPmName('');
      setPmNumber('');
      setPmInstructions('');
      onToast('success', 'Payment gateway saved!');
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setSavingPm(false);
    }
  };

  const handleCreateAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    setSavingAnn(true);
    try {
      await createAnnouncement({
        type: annType,
        title: annTitle,
        message: annMessage,
        isActive: true,
      });
      setAnnTitle('');
      setAnnMessage('');
      onToast('success', 'Announcement published!');
      await onRefresh();
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setSavingAnn(false);
    }
  };

  if (mode === 'customers') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-2xl font-bold uppercase tracking-wide text-[#0F172A]">
            Customers &amp; Wallet Control
          </h2>
          <p className="text-xs text-slate-500">
            View customer accounts, adjust wallet balances with audit ledger records, or block
            suspicious accounts.
          </p>
        </div>

        {users.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm py-10 text-center text-sm text-slate-500">
            No registered customers yet.
          </div>
        ) : (
          <div className="space-y-3">
            {users.map((u) => (
              <div
                key={u.uid}
                className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <span className="text-sm font-bold text-[#0F172A]">{u.displayName}</span>
                      {u.isBlocked && (
                        <span className="text-xs font-semibold text-rose-700">· Blocked</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-600 break-all">
                      {u.email}
                      {u.phone ? ` · ${u.phone}` : ''}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 tabular-nums">
                      <span className="font-mono text-emerald-700 font-bold">
                        Bal: {formatBDT(u.walletBalance)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Spent: {formatBDT(u.totalSpent)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{u.ordersCount} orders</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateTime(u.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setAdjustUid(adjustUid === u.uid ? null : u.uid)}
                      className="min-h-[38px] px-3.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-xs font-semibold text-white cursor-pointer"
                    >
                      Adjust Wallet
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        toggleUserBlocked(u.uid, !u.isBlocked)
                          .then(() => {
                            onToast('success', u.isBlocked ? 'Customer unblocked.' : 'Customer blocked.');
                            return onRefresh();
                          })
                          .catch((err) => onToast('error', extractFriendlyError(err)))
                      }
                      className="min-h-[38px] px-3.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-semibold text-rose-700 cursor-pointer"
                    >
                      {u.isBlocked ? 'Unblock' : 'Block'}
                    </button>
                  </div>
                </div>

                {adjustUid === u.uid && (
                  <form
                    onSubmit={handleAdjustWallet}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-200"
                  >
                    <select
                      value={adjustType}
                      onChange={(e) =>
                        setAdjustType(e.target.value as 'admin_credit' | 'admin_debit')
                      }
                      className="min-h-[40px] px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-[#0F172A]"
                    >
                      <option value="admin_credit">Credit (+)</option>
                      <option value="admin_debit">Debit (-)</option>
                    </select>
                    <input
                      type="number"
                      required
                      min={1}
                      step="any"
                      value={adjustAmt}
                      onChange={(e) => setAdjustAmt(e.target.value)}
                      placeholder="Amount ৳"
                      className="min-h-[40px] px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
                    />
                    <input
                      type="text"
                      required
                      maxLength={200}
                      value={adjustReason}
                      onChange={(e) => setAdjustReason(e.target.value)}
                      placeholder="Reason"
                      className="min-h-[40px] px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
                    />
                    <button
                      type="submit"
                      disabled={adjustBusy}
                      className="min-h-[40px] px-4 rounded-lg bg-[#E50914] hover:bg-[#c90710] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {adjustBusy ? 'Applying...' : 'Apply'}
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Branding, Banner, Support Links, Notice Board, Payment Gateways & Announcements Mode
  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSaveBranding}
        className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-4"
      >
        <h2 className="text-2xl font-bold uppercase tracking-wide text-[#0F172A]">
          Branding, Banner &amp; Notice Board
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">Shop Name</span>
            <input
              type="text"
              required
              maxLength={80}
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">Tagline</span>
            <input
              type="text"
              maxLength={160}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">Shop Logo</span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
              />
              <label className="min-h-[42px] px-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleBrandImage(e, 'logo')}
                />
              </label>
            </div>
            <ImageWithFallback
              src={logoUrl}
              alt="Shop Logo"
              className="w-14 h-14 rounded-xl object-cover border border-slate-200 mt-1"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">Website Banner</span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={bannerUrl}
                onChange={(e) => setBannerUrl(e.target.value)}
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
              />
              <label className="min-h-[42px] px-3 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleBrandImage(e, 'banner')}
                />
              </label>
            </div>
            <ImageWithFallback
              src={bannerUrl}
              alt="Shop Banner"
              className="w-44 h-16 rounded-xl object-cover border border-slate-200 mt-1"
            />
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-600">Notice Board Message</span>
          <textarea
            rows={2}
            maxLength={500}
            value={noticeBoard}
            onChange={(e) => setNoticeBoard(e.target.value)}
            className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
          />
        </label>

        {/* Home Page Support Buttons */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">Home Page Support Buttons</h3>
            <p className="text-xs text-slate-500">
              These 3 links power the dark navy support buttons directly below the banner.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600">Telegram Support URL</span>
              <input
                type="url"
                maxLength={300}
                value={telegramSupportUrl}
                onChange={(e) => setTelegramSupportUrl(e.target.value)}
                placeholder="https://t.me/..."
                className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-[#0F172A] focus:outline-none focus:border-[#E50914]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600">Telegram Group URL</span>
              <input
                type="url"
                maxLength={300}
                value={telegramGroupUrl}
                onChange={(e) => setTelegramGroupUrl(e.target.value)}
                placeholder="https://t.me/..."
                className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-[#0F172A] focus:outline-none focus:border-[#E50914]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-600">WhatsApp Support URL</span>
              <input
                type="url"
                maxLength={300}
                value={whatsappSupportUrl}
                onChange={(e) => setWhatsappSupportUrl(e.target.value)}
                placeholder="https://wa.me/..."
                className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-[#0F172A] focus:outline-none focus:border-[#E50914]"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">Fallback Support Label</span>
            <input
              type="text"
              maxLength={120}
              value={supportLabel}
              onChange={(e) => setSupportLabel(e.target.value)}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-600">
              Fallback Support Link (WhatsApp/Telegram URL)
            </span>
            <input
              type="url"
              maxLength={300}
              value={supportLink}
              onChange={(e) => setSupportLink(e.target.value)}
              placeholder="https://t.me/..."
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
            />
          </label>
        </div>

        <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0F172A] cursor-pointer">
          <input
            type="checkbox"
            checked={noticeEnabled}
            onChange={(e) => setNoticeEnabled(e.target.checked)}
            className="w-4 h-4 accent-[#E50914]"
          />
          Display Notice Board on Home Page
        </label>

        <div>
          <button
            type="submit"
            disabled={savingBrand}
            className="min-h-[46px] px-6 rounded-xl bg-[#E50914] hover:bg-[#c90710] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 shadow-sm"
          >
            {savingBrand && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Branding &amp; Notice
          </button>
        </div>
      </form>

      {/* Payment Gateways Editor */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-4">
        <h3 className="text-xl font-bold uppercase tracking-wide text-[#0F172A]">
          Bangladeshi Payment Gateways
        </h3>

        <div className="space-y-2.5">
          {paymentMethods.map((pm) => (
            <PaymentRow key={pm.id} method={pm} onToast={onToast} />
          ))}
        </div>

        <form
          onSubmit={handleAddPayment}
          className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <input
            type="text"
            required
            value={pmName}
            onChange={(e) => setPmName(e.target.value)}
            placeholder="Name (e.g. bKash)"
            className="min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
          />
          <input
            type="text"
            required
            value={pmNumber}
            onChange={(e) => setPmNumber(e.target.value)}
            placeholder="Account Number"
            className="min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
          />
          <select
            value={pmType}
            onChange={(e) => setPmType(e.target.value as PaymentAccountType)}
            className="min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-[#0F172A]"
          >
            <option value="Personal">Personal</option>
            <option value="Merchant">Merchant</option>
            <option value="Agent">Agent</option>
          </select>
          <input
            type="color"
            aria-label="Accent color"
            value={pmColor}
            onChange={(e) => setPmColor(e.target.value)}
            className="min-h-[42px] w-full rounded-xl bg-slate-50 border border-slate-200 p-1 cursor-pointer"
          />
          <button
            type="submit"
            disabled={savingPm}
            className="min-h-[42px] px-4 rounded-xl bg-[#E50914] hover:bg-[#c90710] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Gateway
          </button>
        </form>
      </div>

      {/* Announcements (Special Offers & New Panels) */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#E50914]" />
          <h3 className="text-xl font-bold uppercase tracking-wide text-[#0F172A]">
            Announcements &amp; Offers
          </h3>
        </div>

        <form onSubmit={handleCreateAnnouncement} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={annType}
              onChange={(e) => setAnnType(e.target.value as AnnouncementType)}
              className="min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-[#0F172A]"
            >
              <option value="offer">Special Offer</option>
              <option value="panel">New Panel</option>
              <option value="maintenance">Maintenance</option>
              <option value="info">General Info</option>
            </select>
            <input
              type="text"
              required
              maxLength={100}
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Headline"
              className="sm:col-span-2 min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              required
              maxLength={400}
              value={annMessage}
              onChange={(e) => setAnnMessage(e.target.value)}
              placeholder="Message shown in customer Notification Drawer..."
              className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
            />
            <button
              type="submit"
              disabled={savingAnn}
              className="min-h-[42px] px-5 rounded-xl bg-[#E50914] hover:bg-[#c90710] text-white text-sm font-semibold cursor-pointer whitespace-nowrap shadow-sm"
            >
              {savingAnn ? 'Posting...' : 'Publish'}
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {announcements.map((a) => (
            <div
              key={a.id}
              className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#0F172A]">
                  <span className="text-[#E50914] capitalize">{a.type}</span> · {a.title}
                </div>
                <div className="text-xs text-slate-600 truncate">{a.message}</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  deleteAnnouncement(a.id)
                    .then(() => {
                      onToast('success', 'Announcement deleted.');
                      return onRefresh();
                    })
                    .catch((err) => onToast('error', extractFriendlyError(err)))
                }
                aria-label="Delete announcement"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PaymentRow({
  method,
  onToast,
}: {
  method: PaymentMethod;
  onToast: (t: 'success' | 'error' | 'info', m: string) => void;
}) {
  const [number, setNumber] = useState(method.accountNumber);
  const [type, setType] = useState<PaymentAccountType>(method.accountType);
  const [enabled, setEnabled] = useState(method.isEnabled);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await upsertPaymentMethod(method.id, {
        name: method.name,
        accountNumber: number,
        accountType: type,
        instructions: method.instructions,
        accentColor: method.accentColor,
        isEnabled: enabled,
        sortOrder: method.sortOrder,
      });
      onToast('success', `Saved ${method.name}!`);
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2 min-w-[96px]">
        <span
          className="w-3 h-3 rounded-sm shrink-0"
          style={{ backgroundColor: method.accentColor || '#E50914' }}
          aria-hidden="true"
        />
        <span className="text-sm font-semibold text-[#0F172A]">{method.name}</span>
      </div>
      <input
        type="text"
        value={number}
        onChange={(e) => setNumber(e.target.value)}
        className="flex-1 min-w-[150px] min-h-[38px] px-3 rounded-lg bg-white border border-slate-200 font-mono text-xs text-[#0F172A] focus:outline-none focus:border-[#E50914]"
      />
      <select
        value={type}
        onChange={(e) => setType(e.target.value as PaymentAccountType)}
        className="min-h-[38px] px-2.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-[#0F172A]"
      >
        <option value="Personal">Personal</option>
        <option value="Merchant">Merchant</option>
        <option value="Agent">Agent</option>
      </select>
      <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          className="accent-[#E50914]"
        />
        Active
      </label>
      <button
        type="button"
        disabled={saving}
        onClick={handleSave}
        className="min-h-[38px] px-3.5 rounded-lg bg-[#E50914] hover:bg-[#c90710] text-white text-xs font-semibold cursor-pointer"
      >
        {saving ? 'Saving...' : 'Save'}
      </button>
      <button
        type="button"
        onClick={() => {
          if (window.confirm(`Delete ${method.name} payment gateway?`)) {
            deletePaymentMethod(method.id)
              .then(() => onToast('success', 'Gateway removed.'))
              .catch((err) => onToast('error', extractFriendlyError(err)));
          }
        }}
        aria-label={`Delete ${method.name}`}
        className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
