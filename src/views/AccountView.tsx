import { useEffect, useState, type FormEvent } from 'react';
import { sendEmailVerification } from 'firebase/auth';
import {
  Loader2,
  LogOut,
  MailCheck,
  ShieldCheck,
  User,
  Wallet,
  LayoutDashboard,
} from 'lucide-react';
import { auth } from '../firebase';
import { updateOwnProfile } from '../services/shopService';
import { type UserProfile } from '../types';
import { extractFriendlyError, formatBDT, formatDateTime } from '../utils/format';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface Props {
  userProfile: UserProfile | null;
  isAdmin: boolean;
  isVerified: boolean;
  onRequireAuth: () => void;
  onSignOut: () => void;
  onGoToAdmin: () => void;
  onGoToWallet: () => void;
  onRefreshVerification: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function AccountView({
  userProfile,
  isAdmin,
  isVerified,
  onRequireAuth,
  onSignOut,
  onGoToAdmin,
  onGoToWallet,
  onRefreshVerification,
  onToast,
}: Props) {
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    setDisplayName(userProfile?.displayName || '');
    setPhone(userProfile?.phone || '');
  }, [userProfile?.displayName, userProfile?.phone]);

  if (!userProfile) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
          <User className="w-8 h-8 text-[#E50914]" />
        </div>
        <h1 className="text-3xl font-bold uppercase tracking-wide text-[#0F172A]">Account</h1>
        <p className="text-sm text-slate-600">
          Sign in or register to manage your profile, wallet balance, orders, and license keys.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onRequireAuth}
            className="min-h-[48px] px-7 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            Sign In / Register
          </button>
          <PWAInstallButton />
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!isVerified) {
      onToast('error', 'Please verify your email before updating profile details.');
      return;
    }
    setSaving(true);
    try {
      await updateOwnProfile(userProfile.uid, displayName, phone);
      onToast('success', 'Profile updated successfully.');
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setSaving(false);
    }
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
    <div className="max-w-3xl space-y-5 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#0F172A]">
            My Account
          </h1>
          <p className="text-sm text-slate-500">
            Manage your profile information, security status, and wallet.
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[42px] px-4 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-[#0F172A] text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
        >
          <LogOut className="w-4 h-4 text-[#E50914]" />
          Secure Logout
        </button>
      </div>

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
              className="min-h-[40px] px-3.5 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
            >
              {verifying ? 'Sending...' : 'Resend Link'}
            </button>
            <button
              type="button"
              onClick={onRefreshVerification}
              className="min-h-[40px] px-3.5 rounded-full bg-white border border-amber-300 text-amber-900 text-xs font-bold cursor-pointer"
            >
              Refresh Status
            </button>
          </div>
        </div>
      )}

      {isAdmin && (
        <div className="rounded-2xl bg-[#0F172A] text-white p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-7 h-7 text-[#E50914] shrink-0" />
            <div>
              <h2 className="text-xl font-bold uppercase tracking-wide text-white">
                Admin Dashboard
              </h2>
              <p className="text-xs text-slate-300">
                Control panels, categories, prices, license keys, orders, funds, customers &amp;
                branding.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToAdmin}
            className="min-h-[44px] px-5 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors"
          >
            <LayoutDashboard className="w-4 h-4" />
            Open Admin
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5">
          <div className="text-xs font-medium text-slate-500">Wallet Balance</div>
          <div className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
            {formatBDT(userProfile.walletBalance)}
          </div>
          <button
            type="button"
            onClick={onGoToWallet}
            className="text-xs font-bold text-[#E50914] hover:text-[#C40812] inline-flex items-center gap-1 mt-2 cursor-pointer"
          >
            <Wallet className="w-3.5 h-3.5" />
            Add Fund
          </button>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5">
          <div className="text-xs font-medium text-slate-500">Total Spent</div>
          <div className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
            {formatBDT(userProfile.totalSpent)}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5">
          <div className="text-xs font-medium text-slate-500">Orders Placed</div>
          <div className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
            {userProfile.ordersCount}
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h2 className="text-base font-bold text-[#0F172A]">Install Mobile App</h2>
          <p className="text-xs text-slate-500">
            Add MISHKAT PANEL SHOP to your home screen for fast app-like access.
          </p>
        </div>
        <PWAInstallButton />
      </div>

      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <h2 className="text-xl font-bold uppercase tracking-wide text-[#0F172A]">
            Profile Details
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            Joined {formatDateTime(userProfile.createdAt)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">Full Name</span>
            <input
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full min-h-[46px] px-4 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm text-[#0F172A] focus:outline-none transition-colors"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">Phone Number</span>
            <input
              type="tel"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full min-h-[46px] px-4 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm font-mono text-[#0F172A] placeholder:text-slate-400 focus:outline-none transition-colors"
            />
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">Email Address (read-only)</span>
          <input
            type="email"
            disabled
            value={userProfile.email}
            className="w-full min-h-[46px] px-4 rounded-xl bg-slate-100 border border-slate-200 text-sm text-slate-500 cursor-not-allowed"
          />
        </label>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[46px] px-6 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 shadow-sm"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          Save Profile
        </button>
      </form>
    </div>
  );
}
