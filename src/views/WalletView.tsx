import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Copy,
  CreditCard,
  FileText,
  Info,
  Loader2,
  Send,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import { submitFundRequest } from '../services/shopService';
import {
  type FundRequestRecord,
  type PaymentMethod,
  type UserProfile,
  type WalletTransactionRecord,
} from '../types';
import { copyToClipboard, extractFriendlyError, formatBDT, formatDateTime } from '../utils/format';
import { MCrownWatermark } from '../components/MCrownWatermark';

interface Props {
  userProfile: UserProfile | null;
  isVerified: boolean;
  paymentMethods: PaymentMethod[];
  fundRequests: FundRequestRecord[];
  transactions: WalletTransactionRecord[];
  onRequireAuth: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const PRESET_AMOUNTS = [100, 200, 500, 1000];

function GatewayLogo({ name, accentColor, size = 'sm' }: { name: string; accentColor?: string; size?: 'sm' | 'lg' }) {
  const lower = name.toLowerCase();
  const box = size === 'lg' ? 'w-12 h-12' : 'w-7 h-7';

  if (lower.includes('bkash')) {
    return (
      <svg viewBox="0 0 48 48" className={`${box} shrink-0`} aria-hidden="true">
        <polygon points="10,8 28,18 22,29" fill="#E2136E" />
        <polygon points="28,18 39,20 26,31" fill="#C20D5D" />
        <polygon points="22,29 26,31 19,42" fill="#F03D8C" />
        <polygon points="28,18 22,29 14,24" fill="#FF66A8" />
        <polygon points="39,20 44,23 35,26" fill="#9E0A4C" />
      </svg>
    );
  }

  if (lower.includes('nagad')) {
    return (
      <svg viewBox="0 0 48 48" className={`${box} shrink-0`} aria-hidden="true">
        <circle cx="24" cy="24" r="19" fill="#F7941D" />
        <circle cx="24" cy="24" r="13" fill="#ED1C24" />
        <path
          d="M24 12 C28 16, 33 19, 32 27 C31 32, 27 35, 22 35 C17 35, 15 30, 17 24 C19 19, 24 17, 24 12 Z"
          fill="#FFF200"
        />
        <circle cx="24" cy="25" r="5" fill="#F7941D" />
      </svg>
    );
  }

  if (lower.includes('upay')) {
    return (
      <svg viewBox="0 0 48 48" className={`${box} shrink-0`} aria-hidden="true">
        <path
          d="M12 18 V26 C12 34, 18 39, 24 39 C30 39, 36 34, 36 26 V18"
          fill="none"
          stroke="#0066B3"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path
          d="M16 25 C18 31, 21 34, 24 34 C27 34, 30 31, 32 25"
          fill="none"
          stroke="#FFC20E"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx="19" cy="14" r="3" fill="#0066B3" />
        <circle cx="29" cy="14" r="3" fill="#0066B3" />
      </svg>
    );
  }

  if (lower.includes('rocket')) {
    return (
      <svg viewBox="0 0 48 48" className={`${box} shrink-0`} aria-hidden="true">
        <circle cx="24" cy="24" r="19" fill="#8C3494" />
        <path d="M24 11 L32 26 L26 26 L26 36 L22 36 L22 26 L16 26 Z" fill="#FFFFFF" />
      </svg>
    );
  }

  return (
    <span
      className={`${box} rounded-full flex items-center justify-center text-white font-black text-xs shrink-0`}
      style={{ backgroundColor: accentColor || '#E50914' }}
      aria-hidden="true"
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function WalletView({
  userProfile,
  isVerified,
  paymentMethods,
  fundRequests,
  transactions,
  onRequireAuth,
  onToast,
}: Props) {
  const enabledMethods = useMemo(
    () => paymentMethods.filter((m) => m.isEnabled).sort((a, b) => a.sortOrder - b.sortOrder),
    [paymentMethods],
  );

  const [selectedMethodId, setSelectedMethodId] = useState<string>('');
  const [amount, setAmount] = useState('100');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [note, setNote] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedNum, setCopiedNum] = useState(false);
  const [historyTab, setHistoryTab] = useState<'requests' | 'ledger'>('requests');

  if (!userProfile) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
          <Wallet className="w-8 h-8 text-[#E50914]" />
        </div>
        <h1 className="text-3xl font-black uppercase tracking-wide text-[#0A0A0C]">
          Add <span className="text-[#E50914]">Fund</span>
        </h1>
        <p className="text-sm text-slate-600">
          Sign in to top up your wallet via bKash, Nagad, Rocket, or Upay and view your balance.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="min-h-[48px] px-7 rounded-full bg-gradient-to-b from-[#FF1E27] to-[#C40812] text-white text-sm font-extrabold shadow-md shadow-[#E50914]/30 cursor-pointer"
        >
          Sign In to Add Fund
        </button>
      </div>
    );
  }

  const activeMethod =
    enabledMethods.find((m) => m.id === selectedMethodId) || enabledMethods[0] || null;

  const handleCopyNumber = async () => {
    if (!activeMethod) return;
    const ok = await copyToClipboard(activeMethod.accountNumber);
    if (ok) {
      setCopiedNum(true);
      onToast('success', `${activeMethod.name} number copied!`);
      setTimeout(() => setCopiedNum(false), 2000);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isVerified) {
      onToast('error', 'Please verify your email address in the Account tab first.');
      return;
    }
    if (!activeMethod) {
      onToast('error', 'No payment method is currently available.');
      return;
    }
    const amtNum = Number(amount);
    if (!Number.isFinite(amtNum) || amtNum < 10) {
      onToast('error', 'Minimum deposit amount is ৳10.');
      return;
    }
    if (senderNumber.trim().length < 5) {
      onToast('error', 'Enter a valid sender mobile number.');
      return;
    }
    if (trxId.trim().length < 4) {
      onToast('error', 'Enter a valid Transaction ID (TrxID).');
      return;
    }

    setSubmitting(true);
    try {
      await submitFundRequest({
        userId: userProfile.uid,
        userName: userProfile.displayName,
        userEmail: userProfile.email,
        method: activeMethod,
        amount: amtNum,
        senderNumber,
        transactionId: trxId,
        note,
      });
      setSenderNumber('');
      setTrxId('');
      setNote('');
      onToast(
        'success',
        'Fund request submitted! Wallet balance will update once Admin verifies your payment.',
      );
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const numericAmount = Number(amount);

  return (
    <div className="space-y-4 pb-2">
      {/* Dark Black + Red Diagonal Hero Balance Card (matching Add Fund reference) */}
      <div className="relative rounded-[22px] bg-[#070709] text-white px-4 sm:px-6 py-5 overflow-hidden shadow-[0_10px_28px_rgba(0,0,0,0.22)]">
        {/* Diagonal red corner slashes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-8 -top-10 w-32 h-32 bg-gradient-to-br from-[#E50914] via-[#7F1D1D] to-transparent rotate-[32deg] opacity-90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-8 -top-12 w-3 h-28 bg-[#E50914] rotate-[38deg] opacity-85"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -bottom-10 w-36 h-32 bg-gradient-to-tl from-[#E50914]/90 via-[#991B1B]/60 to-transparent rotate-[28deg]"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
            <div className="w-[62px] h-[62px] sm:w-[70px] sm:h-[70px] rounded-full border-[2.5px] border-[#E50914] bg-[#0A0A0C] flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(229,9,20,0.4)]">
              <Wallet className="w-7 h-7 sm:w-8 sm:h-8 text-[#FF1E27] fill-[#FF1E27]/25" strokeWidth={2.2} />
            </div>

            <div className="h-14 w-[1.5px] bg-[#E50914]/85 shrink-0" aria-hidden="true" />

            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-slate-200 tracking-tight truncate">
                Available Wallet Balance
              </div>
              <div className="font-sans text-[34px] sm:text-5xl font-black text-white tabular-nums leading-none mt-1">
                {formatBDT(userProfile.walletBalance)}
              </div>
            </div>
          </div>

          {/* Right metallic M + Red Crown Emblem */}
          <svg
            viewBox="0 0 110 95"
            className="w-16 h-14 sm:w-20 sm:h-16 shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]"
            aria-hidden="true"
          >
            <path d="M32,26 L40,8 L55,20 L70,8 L78,26 Z" fill="#FF1E27" />
            <rect x="34" y="27" width="42" height="5" rx="2.5" fill="#E50914" />
            <polygon
              points="14,88 14,36 34,36 55,66 76,36 96,36 96,88 78,88 78,56 55,88 32,56 32,88"
              fill="#64748B"
            />
            <polygon points="78,54 96,36 96,88 78,88" fill="#E50914" />
          </svg>
        </div>
      </div>

      {/* Main Deposit Card */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 space-y-4">
          {/* Select Payment Method White Card */}
          <div className="rounded-[22px] bg-white border border-slate-200/90 shadow-[0_6px_20px_rgba(15,23,42,0.06)] p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-b from-[#FF1E27] to-[#C40812] text-white flex items-center justify-center shadow-sm shrink-0">
                <CreditCard className="w-4 h-4" strokeWidth={2.3} />
              </span>
              <h2 className="text-[15px] sm:text-base font-black text-[#0A0A0C]">
                Select Payment Method
              </h2>
            </div>

            {enabledMethods.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                Payment gateways are not configured yet. Admin can add bKash, Nagad, Rocket, and
                Upay numbers from the Admin Dashboard.
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {enabledMethods.map((m) => {
                  const active = activeMethod?.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMethodId(m.id)}
                      className={`relative min-h-[54px] px-2 sm:px-3 rounded-2xl border-[1.5px] transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        active
                          ? 'bg-white border-[#E50914] shadow-[0_4px_12px_rgba(229,9,20,0.16)]'
                          : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
                      }`}
                    >
                      <GatewayLogo name={m.name} accentColor={m.accentColor} size="sm" />
                      <span className="text-xs sm:text-[13px] font-black text-[#0A0A0C] truncate">
                        {m.name}
                      </span>
                      {active && (
                        <span className="w-5 h-5 rounded-full bg-[#E50914] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {enabledMethods.length > 0 && (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Preset Amount Pills Row (৳100, ৳200, ৳500, ৳1000) */}
              <div className="grid grid-cols-4 gap-2">
                {PRESET_AMOUNTS.map((preset) => {
                  const active = numericAmount === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmount(String(preset))}
                      className={`h-[44px] rounded-full border-[1.5px] text-sm font-black font-mono tabular-nums transition-all cursor-pointer ${
                        active
                          ? 'bg-rose-50 border-[#E50914] text-[#0A0A0C] shadow-xs'
                          : 'bg-white border-slate-200 text-[#0A0A0C] hover:border-slate-300 shadow-xs'
                      }`}
                    >
                      ৳{preset}
                    </button>
                  );
                })}
              </div>

              {/* Payment Number Dark Crimson Banner + Instructions + Inputs */}
              <div className="rounded-[22px] bg-white border border-slate-200/90 shadow-[0_6px_22px_rgba(15,23,42,0.07)] overflow-hidden">
                {activeMethod && (
                  <div className="relative bg-gradient-to-r from-[#2D050A] via-[#6E0A12] to-[#3B060C] text-white px-4 py-4 flex items-center justify-between gap-2.5 overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-8 -top-8 w-36 h-36 rounded-full bg-[#FF1E27]/25 blur-2xl"
                    />

                    <div className="relative z-10 flex items-center gap-2.5 shrink-0">
                      <GatewayLogo name={activeMethod.name} accentColor={activeMethod.accentColor} size="lg" />
                      <div className="leading-tight">
                        <div className="text-lg sm:text-xl font-black tracking-tight">
                          {activeMethod.name}
                        </div>
                        {activeMethod.accountType && (
                          <div className="text-[10px] font-semibold text-rose-200/90 uppercase tracking-wider">
                            {activeMethod.accountType}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="relative z-10 h-11 w-[1px] bg-white/30 shrink-0" aria-hidden="true" />

                    <div className="relative z-10 min-w-0 flex-1 text-left">
                      <div className="text-[11px] font-semibold text-rose-100/90">
                        Payment Number
                      </div>
                      <div className="font-mono text-base sm:text-xl font-black tracking-wide tabular-nums truncate">
                        {activeMethod.accountNumber}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyNumber}
                      aria-label="Copy payment number"
                      className="relative z-10 w-11 h-11 rounded-full border-[1.5px] border-white/60 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      {copiedNum ? (
                        <Check className="w-5 h-5 text-emerald-300" />
                      ) : (
                        <Copy className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                )}

                <div className="p-4 sm:p-5 space-y-4">
                  {/* Numbered Payment Instructions */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[#E50914] font-black text-sm">
                      <Info className="w-4 h-4 fill-[#E50914] text-white shrink-0" />
                      <span>Payment Instructions:</span>
                    </div>
                    <ol className="space-y-1.5 text-[13px] font-semibold text-[#0A0A0C] leading-snug">
                      <li className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-[#E50914] text-white text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          1
                        </span>
                        <span>
                          Send Money{' '}
                          <strong className="font-mono text-[#E50914]">
                            {Number.isFinite(numericAmount) && numericAmount > 0
                              ? formatBDT(numericAmount)
                              : ''}
                          </strong>{' '}
                          to the above {activeMethod?.name || 'payment'} number.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-[#E50914] text-white text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          2
                        </span>
                        <span>Then enter your Sender Number and Transaction ID (TrxID).</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-[#E50914] text-white text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          3
                        </span>
                        <span>Click Submit after payment.</span>
                      </li>
                    </ol>
                    {activeMethod?.instructions && (
                      <p className="text-[11px] text-slate-500 pl-7 leading-relaxed">
                        {activeMethod.instructions}
                      </p>
                    )}
                  </div>

                  {/* Pill Input: Your Sender Number */}
                  <div className="space-y-2.5">
                    <label className="relative flex items-center">
                      <span className="sr-only">Your Sender Number</span>
                      <span className="absolute left-3 w-7 h-7 rounded-full bg-[#0A0A0C] text-white flex items-center justify-center pointer-events-none">
                        <UserIcon className="w-4 h-4 fill-white" />
                      </span>
                      <input
                        type="tel"
                        required
                        maxLength={30}
                        value={senderNumber}
                        onChange={(e) => setSenderNumber(e.target.value)}
                        placeholder="Your Sender Number"
                        className="w-full h-[50px] pl-12 pr-4 rounded-full bg-slate-50 border border-slate-200 focus:border-[#E50914] focus:bg-white text-sm font-semibold text-[#0A0A0C] placeholder:text-slate-400 focus:outline-none transition-colors"
                      />
                    </label>

                    {/* Pill Input: Transaction ID (TrxID) */}
                    <label className="relative flex items-center">
                      <span className="sr-only">Transaction ID (TrxID)</span>
                      <span className="absolute left-3 w-7 h-7 rounded-full bg-[#0A0A0C] text-white flex items-center justify-center pointer-events-none">
                        <FileText className="w-3.5 h-3.5" />
                      </span>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={trxId}
                        onChange={(e) => setTrxId(e.target.value)}
                        placeholder="Transaction ID (TrxID)"
                        className="w-full h-[50px] pl-12 pr-4 rounded-full bg-slate-50 border border-slate-200 focus:border-[#E50914] focus:bg-white text-sm font-mono font-semibold uppercase text-[#0A0A0C] placeholder:font-sans placeholder:normal-case placeholder:text-slate-400 focus:outline-none transition-colors"
                      />
                    </label>

                    {/* Custom Amount / Optional Note toggle */}
                    <div className="flex items-center justify-between px-1 pt-0.5">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Deposit Amount:{' '}
                        <strong className="font-mono text-[#0A0A0C]">
                          {Number.isFinite(numericAmount) && numericAmount > 0
                            ? formatBDT(numericAmount)
                            : '৳0'}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowCustom((v) => !v)}
                        className="text-[11px] font-bold text-[#E50914] hover:underline cursor-pointer"
                      >
                        {showCustom ? 'Hide custom / note' : 'Custom amount / Note?'}
                      </button>
                    </div>

                    {showCustom && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        <input
                          type="number"
                          required
                          min={10}
                          max={500000}
                          step="any"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          placeholder="Custom Amount (৳)"
                          aria-label="Custom Amount in BDT"
                          className="w-full h-[44px] px-4 rounded-full bg-slate-50 border border-slate-200 focus:border-[#E50914] focus:bg-white text-sm font-mono font-bold text-[#0A0A0C] placeholder:font-sans placeholder:text-slate-400 focus:outline-none"
                        />
                        <input
                          type="text"
                          maxLength={240}
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          placeholder="Note (Optional)"
                          aria-label="Optional Payment Note"
                          className="w-full h-[44px] px-4 rounded-full bg-slate-50 border border-slate-200 focus:border-[#E50914] focus:bg-white text-sm text-[#0A0A0C] placeholder:text-slate-400 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Full-width Glossy Red Pill Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-[52px] px-6 rounded-full bg-gradient-to-b from-[#FF2530] via-[#E50914] to-[#9E050D] hover:brightness-110 text-white text-sm sm:text-[15px] font-extrabold inline-flex items-center justify-center gap-2.5 shadow-[0_10px_22px_rgba(229,9,20,0.4)] cursor-pointer transition-all disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                ) : (
                  <Send className="w-5 h-5 fill-white shrink-0" />
                )}
                <span>Submit Payment for Verification</span>
              </button>
            </form>
          )}
        </div>

        {/* Right / Below: Deposits & Ledger History Card */}
        <div className="lg:col-span-2 rounded-[22px] bg-white border border-slate-200/90 shadow-[0_6px_20px_rgba(15,23,42,0.06)] p-4 sm:p-5 space-y-3.5 h-fit">
          <div className="flex items-center gap-1 p-1 rounded-full bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setHistoryTab('requests')}
              className={`flex-1 min-h-[38px] rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                historyTab === 'requests'
                  ? 'bg-gradient-to-b from-[#FF1E27] to-[#C40812] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0A0A0C]'
              }`}
            >
              Deposits ({fundRequests.length})
            </button>
            <button
              type="button"
              onClick={() => setHistoryTab('ledger')}
              className={`flex-1 min-h-[38px] rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                historyTab === 'ledger'
                  ? 'bg-gradient-to-b from-[#FF1E27] to-[#C40812] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0A0A0C]'
              }`}
            >
              Ledger ({transactions.length})
            </button>
          </div>

          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {historyTab === 'requests' ? (
              fundRequests.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">
                  No deposit requests submitted yet.
                </p>
              ) : (
                fundRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-[#0A0A0C]">{req.methodName}</span>
                      <span className="font-mono text-sm font-black text-[#0A0A0C] tabular-nums">
                        {formatBDT(req.amount)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                      <span className="font-mono text-slate-700 font-bold">{req.transactionId}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`capitalize font-extrabold ${
                          req.status === 'approved'
                            ? 'text-emerald-600'
                            : req.status === 'rejected'
                              ? 'text-rose-600'
                              : 'text-amber-600'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      From {req.senderNumber} · {formatDateTime(req.createdAt)}
                    </div>
                    {req.adminNote && (
                      <div className="text-[11px] text-slate-700 border-t border-slate-200 pt-1.5">
                        Note: {req.adminNote}
                      </div>
                    )}
                  </div>
                ))
              )
            ) : transactions.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">
                No wallet transactions yet.
              </p>
            ) : (
              transactions.map((tx) => {
                const isCredit = tx.amount >= 0;
                return (
                  <div
                    key={tx.id}
                    className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          isCredit
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {isCredit ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#0A0A0C] line-clamp-2">
                          {tx.description}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {formatDateTime(tx.createdAt)} · Bal {formatBDT(tx.balanceAfter)}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`font-mono text-sm font-black tabular-nums shrink-0 ${
                        isCredit ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {isCredit ? '+' : '-'}
                      {formatBDT(Math.abs(tx.amount))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <MCrownWatermark />
    </div>
  );
}
