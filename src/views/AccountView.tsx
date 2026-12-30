import { useEffect, useState, type FormEvent } from 'react';
import { sendEmailVerification } from 'firebase/auth';
import {
  AlertTriangle,
  Check,
  ClipboardList,
  Crown,
  Download,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  MailCheck,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { ACTIVE_DATABASE_ID, ACTIVE_PROJECT_ID, auth } from '../firebase';
import { updateOwnProfile } from '../services/shopService';
import { type UserProfile } from '../types';
import { extractFriendlyError, formatBDT, formatDateTime } from '../utils/format';
import { APP_VERSION } from '../utils/appVersion';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { MCrownWatermark } from '../components/MCrownWatermark';

interface Props {
  userProfile: UserProfile | null;
  isAdmin: boolean;
  isVerified: boolean;
  profileSyncError?: string | null;
  onRequireAuth: () => void;
  onSignOut: () => void;
  onGoToAdmin: () => void;
  onGoToWallet: () => void;
  onRefreshVerification: () => Promise<void>;
  onCheckUpdates: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function AccountView({
  userProfile,
  isAdmin,
  isVerified,
  profileSyncError,
  onRequireAuth,
  onSignOut,
  onGoToAdmin,
  onGoToWallet,
  onRefreshVerification,
  onCheckUpdates,
  onToast,
}: Props) {
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [editingField, setEditingField] = useState<'name' | 'phone' | null>(null);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setDisplayName(userProfile?.displayName || '');
    setPhone(userProfile?.phone || '');
  }, [userProfile?.displayName, userProfile?.phone]);

  useEffect(() => {
    setAvatarFailed(false);
  }, [userProfile?.photoURL]);

  if (!userProfile) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
          <User className="w-8 h-8 text-[#E50914]" />
        </div>
        <h1 className="text-3xl font-black uppercase tracking-wide text-[#0A0A0C]">
          Your <span className="text-[#E50914]">Account</span>
        </h1>
        <p className="text-sm text-slate-600">
          Sign in or register to manage your profile, wallet balance, orders, and license keys.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onRequireAuth}
            className="min-h-[48px] px-7 rounded-full bg-gradient-to-b from-[#FF1E27] to-[#C40812] text-white text-sm font-extrabold shadow-md shadow-[#E50914]/30 cursor-pointer"
          >
            Sign In / Register
          </button>
          <PWAInstallButton />
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!isVerified) {
      onToast('error', 'Please verify your email before updating profile details.');
      return;
    }
    if (!displayName.trim()) {
      onToast('error', 'Full Name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await updateOwnProfile(userProfile.uid, displayName, phone);
      setEditingField(null);
      onToast('success', 'Profile updated successfully.');
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setDisplayName(userProfile.displayName || '');
    setPhone(userProfile.phone || '');
    setEditingField(null);
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setVerifying(true);
    try {
      await sendEmailVerification(auth.currentUser);
      onToast('success', 'Verification email sent. Check your inbox.');
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4 pb-2">
      {/* Dark Black + Red Diagonal Account Hero Banner (matching Account reference) */}
      <div className="relative rounded-[22px] bg-[#070709] text-white px-4 sm:px-6 py-5 overflow-hidden shadow-[0_10px_28px_rgba(0,0,0,0.22)]">
        {/* Diagonal red slashes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-8 -top-10 w-36 h-32 bg-gradient-to-br from-[#E50914] via-[#7F1D1D] to-transparent rotate-[30deg] opacity-90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-6 -bottom-10 w-24 h-44 bg-[#E50914]/35 rotate-[32deg]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -top-6 w-16 h-48 bg-[#E50914]/55 rotate-[32deg]"
        />
        <Crown
          aria-hidden="true"
          className="pointer-events-none absolute right-4 bottom-3 w-16 h-14 text-[#FF1E27] fill-[#FF1E27] opacity-75 drop-shadow-[0_4px_12px_rgba(229,9,20,0.5)]"
        />

        <div className="relative z-10 flex items-center gap-4">
          {/* Avatar inside crisp red ring */}
          <div className="w-[74px] h-[74px] sm:w-[82px] sm:h-[82px] rounded-full border-[2.5px] border-[#E50914] bg-[#0A0A0C] p-1 shrink-0 shadow-[0_0_20px_rgba(229,9,20,0.35)]">
            {userProfile.photoURL && !avatarFailed ? (
              <img
                src={userProfile.photoURL}
                alt={userProfile.displayName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full rounded-full object-cover block"
              />
            ) : (
              <div className="w-full h-full rounded-full bg-[#14141A] flex items-center justify-center">
                <User className="w-10 h-10 text-white fill-white" />
              </div>
            )}
          </div>

          <div className="h-16 w-[1.5px] bg-[#E50914]/85 shrink-0" aria-hidden="true" />

          <div className="min-w-0 pr-10">
            <div className="text-xs sm:text-sm font-semibold text-slate-300 leading-tight">
              Your Account
            </div>
            <h1 className="font-sans text-xl sm:text-2xl font-black text-white tracking-tight truncate mt-0.5">
              {userProfile.displayName}
            </h1>
            <div className="flex items-center gap-1.5 text-xs text-slate-200 font-semibold mt-1 truncate">
              <Phone className="w-3.5 h-3.5 text-slate-300 shrink-0 fill-slate-300" />
              <span className="font-mono truncate">
                {userProfile.phone || userProfile.email}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Firestore Sync Warning (only if database rules/connection failed) */}
      {profileSyncError && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#E50914] shrink-0 mt-0.5" />
          <div className="space-y-0.5 min-w-0">
            <div className="text-sm font-black text-rose-900">
              Account Logged In · Database Sync Issue
            </div>
            <p className="text-xs text-rose-800 break-words leading-relaxed">
              You are signed in as <strong>{userProfile.email}</strong>, but Firestore ({ACTIVE_PROJECT_ID} · {ACTIVE_DATABASE_ID}) could not sync
              your wallet/profile yet: {profileSyncError}
            </p>
          </div>
        </div>
      )}

      {/* Email Verification Notice (when needed) */}
      {!isVerified && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <MailCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-amber-900">Email Verification Required</div>
              <p className="text-xs text-amber-800">
                Please verify <strong>{userProfile.email}</strong> to place orders and submit fund
                requests securely.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={verifying}
              onClick={handleResendVerification}
              className="min-h-[38px] px-3.5 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
            >
              {verifying ? 'Sending...' : 'Resend Link'}
            </button>
            <button
              type="button"
              onClick={onRefreshVerification}
              className="min-h-[38px] px-3.5 rounded-full bg-white border border-amber-300 text-amber-900 text-xs font-bold cursor-pointer"
            >
              Refresh Status
            </button>
          </div>
        </div>
      )}

      {/* Wallet Balance White Card with + Add Fund Glossy Red Pill */}
      <div className="relative rounded-[22px] bg-white border border-slate-200/90 shadow-[0_6px_22px_rgba(15,23,42,0.06)] px-4 sm:px-6 py-4 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-20 -bottom-6 w-5 h-24 bg-[#E50914]/15 rotate-[32deg]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-12 -bottom-6 w-3 h-24 bg-[#E50914]/25 rotate-[32deg]"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-[56px] h-[56px] rounded-full bg-gradient-to-b from-[#FF2A34] to-[#C40812] text-white flex items-center justify-center shadow-[0_6px_18px_rgba(229,9,20,0.4)] shrink-0">
              <Wallet className="w-7 h-7 fill-white/15" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-slate-600">Wallet Balance</div>
              <div className="font-sans text-[30px] sm:text-4xl font-black text-[#0A0A0C] tabular-nums leading-none mt-0.5">
                {formatBDT(userProfile.walletBalance)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block h-11 w-[1px] bg-[#E50914]/25" aria-hidden="true" />
            <button
              type="button"
              onClick={onGoToWallet}
              className="h-[44px] px-4 sm:px-5 rounded-full bg-gradient-to-b from-[#FF2530] via-[#E50914] to-[#A5050E] hover:brightness-110 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 shadow-[0_6px_16px_rgba(229,9,20,0.35)] whitespace-nowrap cursor-pointer transition-all"
            >
              <Plus className="w-4 h-4" strokeWidth={3} />
              <span>Add Fund</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2-Column Stat Cards: Total Spent & Orders Placed */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="relative rounded-[20px] bg-white border border-slate-200/90 shadow-[0_5px_16px_rgba(15,23,42,0.05)] p-3.5 sm:p-4 overflow-hidden flex items-center gap-3">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-2 -bottom-4 w-4 h-16 bg-[#E50914]/20 rotate-[32deg]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-2 -bottom-4 w-2 h-16 bg-[#E50914]/30 rotate-[32deg]"
          />
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-b from-[#FF2A34] to-[#C40812] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(229,9,20,0.32)] shrink-0">
            <ShoppingCart className="w-5 h-5" strokeWidth={2.4} />
          </div>
          <div className="relative z-10 min-w-0">
            <div className="text-[11px] sm:text-xs font-bold text-slate-600 truncate">
              Total Spent
            </div>
            <div className="font-sans text-xl sm:text-2xl font-black text-[#0A0A0C] tabular-nums leading-tight">
              {formatBDT(userProfile.totalSpent)}
            </div>
          </div>
        </div>

        <div className="relative rounded-[20px] bg-white border border-slate-200/90 shadow-[0_5px_16px_rgba(15,23,42,0.05)] p-3.5 sm:p-4 overflow-hidden flex items-center gap-3">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-2 -bottom-4 w-4 h-16 bg-[#E50914]/20 rotate-[32deg]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-2 -bottom-4 w-2 h-16 bg-[#E50914]/30 rotate-[32deg]"
          />
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-b from-[#FF2A34] to-[#C40812] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(229,9,20,0.32)] shrink-0">
            <ClipboardList className="w-5 h-5" strokeWidth={2.4} />
          </div>
          <div className="relative z-10 min-w-0">
            <div className="text-[11px] sm:text-xs font-bold text-slate-600 truncate">
              Orders Placed
            </div>
            <div className="font-sans text-xl sm:text-2xl font-black text-[#0A0A0C] tabular-nums leading-tight">
              {userProfile.ordersCount}
            </div>
          </div>
        </div>
      </div>

      {/* Admin Dashboard Banner (Admin only) */}
      {isAdmin && (
        <div className="relative rounded-[22px] bg-[#070709] text-white px-5 py-4 overflow-hidden shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -top-8 w-36 h-32 bg-gradient-to-bl from-[#E50914] to-transparent rotate-[28deg] opacity-75"
          />
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#E50914]/20 border border-[#E50914]/50 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-[#FF1E27]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black uppercase tracking-wide text-white leading-tight">
                Admin Dashboard
              </h2>
              <p className="text-xs text-slate-300">
                Manage products, orders, license keys, payments &amp; shop settings.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToAdmin}
            className="relative z-10 min-h-[42px] px-5 rounded-full bg-gradient-to-b from-[#FF1E27] to-[#C40812] hover:brightness-110 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-md"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Open Admin</span>
          </button>
        </div>
      )}

      {/* Profile Details Card (matching Account reference with inline pencil editing) */}
      <div className="rounded-[22px] bg-white border border-slate-200/90 shadow-[0_6px_22px_rgba(15,23,42,0.06)] p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <User className="w-5 h-5 text-[#E50914] fill-[#E50914] shrink-0" />
          <h2 className="text-base sm:text-lg font-black text-[#0A0A0C] whitespace-nowrap">
            Profile Details
          </h2>
          <span className="h-[1.5px] flex-1 bg-gradient-to-r from-[#E50914]/85 to-rose-200" />
        </div>

        <form onSubmit={handleSaveProfile} className="divide-y divide-slate-100">
          {/* Full Name Row */}
          <div className="py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 shrink-0 text-sm font-semibold text-[#0A0A0C]">
              <User className="w-4 h-4 fill-[#0A0A0C] shrink-0" />
              <span>Full Name</span>
            </div>

            {editingField === 'name' ? (
              <div className="flex items-center gap-1.5 flex-1 justify-end min-w-0">
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full max-w-[200px] h-9 px-3 rounded-full bg-slate-50 border border-[#E50914] text-sm font-bold text-[#0A0A0C] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={saving}
                  aria-label="Save name"
                  className="w-8 h-8 rounded-full bg-[#E50914] text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  aria-label="Cancel edit"
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-sm font-black text-[#0A0A0C] truncate">
                  {userProfile.displayName}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingField('name')}
                  aria-label="Edit full name"
                  className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 text-[#0A0A0C] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Phone Number Row */}
          <div className="py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 shrink-0 text-sm font-semibold text-[#0A0A0C]">
              <Phone className="w-4 h-4 fill-[#0A0A0C] shrink-0" />
              <span>Phone Number</span>
            </div>

            {editingField === 'phone' ? (
              <div className="flex items-center gap-1.5 flex-1 justify-end min-w-0">
                <input
                  type="tel"
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full max-w-[180px] h-9 px-3 rounded-full bg-slate-50 border border-[#E50914] text-sm font-mono font-bold text-[#0A0A0C] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={saving}
                  aria-label="Save phone"
                  className="w-8 h-8 rounded-full bg-[#E50914] text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  aria-label="Cancel edit"
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-sm font-mono font-black text-[#0A0A0C] truncate">
                  {userProfile.phone || 'Not set'}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingField('phone')}
                  aria-label="Edit phone number"
                  className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 text-[#0A0A0C] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Email Address Row (read-only) */}
          <div className="py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 shrink-0 text-sm font-semibold text-[#0A0A0C]">
              <Mail className="w-4 h-4 shrink-0" />
              <span>Email Address</span>
            </div>

            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs sm:text-sm font-bold text-[#0A0A0C] truncate">
                {userProfile.email}
              </span>
              <span
                title={isVerified ? 'Verified Email' : 'Unverified'}
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                  isVerified ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                }`}
              >
                <Check className="w-3.5 h-3.5" strokeWidth={2.8} />
              </span>
            </div>
          </div>
        </form>

        <div className="text-[11px] text-slate-400 font-medium tabular-nums pt-0.5 flex items-center justify-between">
          <span>Joined {formatDateTime(userProfile.createdAt)}</span>
          <span>App v{APP_VERSION}</span>
        </div>
      </div>

      {/* Install Mobile App Card (matching Account reference) */}
      <div className="relative rounded-[22px] bg-white border border-slate-200/90 shadow-[0_6px_22px_rgba(15,23,42,0.06)] p-4 sm:p-5 space-y-3 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-6 -top-6 w-4 h-24 bg-[#E50914]/25 rotate-[32deg]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 -top-6 w-3 h-24 bg-[#E50914]/65 rotate-[32deg]"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-[#FF2530] to-[#C40812] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(229,9,20,0.35)] shrink-0">
            <Download className="w-5 h-5" strokeWidth={2.5} />
          </div>
          <h2 className="text-base sm:text-lg font-black text-[#0A0A0C]">
            Install Mobile App
          </h2>
        </div>

        <p className="relative z-10 text-xs sm:text-sm text-slate-600 leading-relaxed">
          Add MISHKAT PANEL SHOP to your home screen for fast app-like access.
        </p>

        <div className="relative z-10">
          <PWAInstallButton variant="fullWidthDark" />
        </div>
      </div>

      {/* Check Updates + Secure Logout Row */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onCheckUpdates}
          className="min-h-[44px] px-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 shadow-sm text-[#0A0A0C] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <RefreshCw className="w-4 h-4 text-[#E50914]" />
          <span>Check Updates</span>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[44px] px-4 rounded-2xl bg-white hover:bg-rose-50 border border-rose-200 shadow-sm text-[#E50914] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Secure Logout</span>
        </button>
      </div>

      <MCrownWatermark />
    </div>
  );
}
