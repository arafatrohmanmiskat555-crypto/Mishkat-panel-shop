import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Copy,
  Loader2,
  ShieldCheck,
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

interface Props {
  userProfile: UserProfile | null;
  isVerified: boolean;
  paymentMethods: PaymentMethod[];
  fundRequests: FundRequestRecord[];
  transactions: WalletTransactionRecord[];
  onRequireAuth: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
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
  const [amount, setAmount] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedNum, setCopiedNum] = useState(false);
  const [historyTab, setHistoryTab] = useState<'requests' | 'ledger'>('requests');

  if (!userProfile) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
          <Wallet className="w-8 h-8 text-[#E50914]" />
        </div>
        <h1 className="text-3xl font-bold uppercase tracking-wide text-[#0F172A]">
          Add Fund &amp; Wallet
        </h1>
        <p className="text-sm text-slate-600">
          Sign in to top up your wallet via bKash, Nagad, Rocket, or Upay and view your balance.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="min-h-[48px] px-7 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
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
      setAmount('');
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

  const pendingAmount = fundRequests
    .filter((r) => r.status === 'pending')
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);

  return (
    <div className="space-y-5 pb-8">
      {/* Dark Black + Red Diagonal Banner Header */}
      <div className="relative -mx-3 sm:mx-0 rounded-b-3xl sm:rounded-2xl bg-[#070709] text-white px-5 py-5 overflow-hidden shadow-md">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -top-10 w-44 h-40 bg-gradient-to-bl from-[#E50914] via-[#7F1D1D] to-transparent rotate-[26deg] opacity-90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-10 -bottom-10 w-24 h-28 bg-[#E50914]/40 rotate-[28deg]"
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Available Wallet Balance
            </div>
            <div className="text-4xl sm:text-5xl font-mono font-black text-white tabular-nums leading-none">
              {formatBDT(userProfile.walletBalance)}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-300 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Protected balance · Instant checkout enabled</span>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-5 sm:border-l sm:border-white/15 sm:pl-6 shrink-0">
            <div>
              <div className="text-[11px] text-slate-400">Total Spent</div>
              <div className="font-mono text-base sm:text-lg font-bold text-white tabular-nums">
                {formatBDT(userProfile.totalSpent)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Pending</div>
              <div className="font-mono text-base sm:text-lg font-bold text-amber-300 tabular-nums">
                {formatBDT(pendingAmount)}
              </div>
            </div>
            <a
              href="#add-fund-form"
              className="h-10 px-4 rounded-full bg-gradient-to-b from-[#FF1E27] to-[#C40812] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md shadow-[#E50914]/35 whitespace-nowrap"
            >
              <Wallet className="w-3.5 h-3.5" />
              Add Fund
            </a>
          </div>
        </div>
      </div>

      {/* Add Fund Form + History */}
      <div id="add-fund-form" className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 rounded-2xl bg-white border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
          <h2 className="text-xl font-bold uppercase tracking-wide text-[#0F172A]">
            Submit Deposit Request
          </h2>

          {enabledMethods.length === 0 ? (
            <p className="text-sm text-slate-500 py-6">
              Payment gateways are not configured yet. Admin can add bKash, Nagad, Rocket, and Upay
              numbers from the Admin Dashboard.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-700">Select Payment Method</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {enabledMethods.map((m) => {
                    const active = activeMethod?.id === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedMethodId(m.id)}
                        className={`min-h-[48px] px-3 rounded-xl border text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                          active
                            ? 'bg-rose-50 border-[#E50914] text-[#0F172A] shadow-sm'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: m.accentColor || '#E50914' }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{m.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeMethod && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="text-xs font-medium text-slate-500">
                        {activeMethod.name} · {activeMethod.accountType}
                      </div>
                      <div className="font-mono text-xl font-bold text-[#0F172A] tracking-wide tabular-nums">
                        {activeMethod.accountNumber}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyNumber}
                      className="min-h-[40px] px-4 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      {copiedNum ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      {copiedNum ? 'Copied' : 'Copy Number'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {activeMethod.instructions}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Amount (BDT)</span>
                  <input
                    type="number"
                    required
                    min={10}
                    max={500000}
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g. 500"
                    className="w-full min-h-[46px] px-4 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm font-mono text-[#0F172A] placeholder:text-slate-400 focus:outline-none transition-colors"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[100, 200, 500, 1000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmount(String(preset))}
                        className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[11px] font-mono font-semibold text-slate-700 cursor-pointer"
                      >
                        ৳{preset}
                      </button>
                    ))}
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Sender Mobile Number</span>
                  <input
                    type="tel"
                    required
                    maxLength={30}
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full min-h-[46px] px-4 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm font-mono text-[#0F172A] placeholder:text-slate-400 focus:outline-none transition-colors"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Transaction ID (TrxID)</span>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder="e.g. BL94X2M1KQ"
                    className="w-full min-h-[46px] px-4 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm font-mono uppercase text-[#0F172A] placeholder:text-slate-400 focus:outline-none transition-colors"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Note (Optional)</span>
                  <input
                    type="text"
                    maxLength={240}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Any extra payment detail"
                    className="w-full min-h-[46px] px-4 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none transition-colors"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] px-5 rounded-xl bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Submit Payment for Verification
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setHistoryTab('requests')}
              className={`flex-1 min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                historyTab === 'requests'
                  ? 'bg-[#E50914] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              Deposits ({fundRequests.length})
            </button>
            <button
              type="button"
              onClick={() => setHistoryTab('ledger')}
              className={`flex-1 min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                historyTab === 'ledger'
                  ? 'bg-[#E50914] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              Ledger ({transactions.length})
            </button>
          </div>

          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {historyTab === 'requests' ? (
              fundRequests.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-10">
                  No deposit requests submitted yet.
                </p>
              ) : (
                fundRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#0F172A]">{req.methodName}</span>
                      <span className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                        {formatBDT(req.amount)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                      <span className="font-mono text-slate-700 font-semibold">{req.transactionId}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`capitalize font-bold ${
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
              <p className="text-xs text-slate-500 text-center py-10">
                No wallet transactions yet.
              </p>
            ) : (
              transactions.map((tx) => {
                const isCredit = tx.amount >= 0;
                return (
                  <div
                    key={tx.id}
                    className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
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
                        <div className="text-xs font-semibold text-[#0F172A] line-clamp-2">
                          {tx.description}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {formatDateTime(tx.createdAt)} · Bal {formatBDT(tx.balanceAfter)}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`font-mono text-sm font-bold tabular-nums shrink-0 ${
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
    </div>
  );
}
