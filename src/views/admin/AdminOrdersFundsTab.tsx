import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Check, KeyRound, Loader2, RotateCcw, X } from 'lucide-react';
import {
  deliverKeyForOrder,
  refundOrderToWallet,
  reviewFundRequest,
  updateOrderStatus,
} from '../../services/shopService';
import {
  ORDER_STATUS_META,
  type FundRequestRecord,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethod,
  type UserProfile,
  type WalletTransactionRecord,
} from '../../types';
import { extractFriendlyError, formatBDT, formatDateTime } from '../../utils/format';
import { PaymentSettingsPanel } from '../../components/PaymentSettingsPanel';

interface Props {
  mode: 'orders' | 'funds';
  adminUid: string;
  orders: OrderRecord[];
  fundRequests: FundRequestRecord[];
  walletTransactions?: WalletTransactionRecord[];
  users?: UserProfile[];
  paymentMethods?: PaymentMethod[];
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function AdminOrdersFundsTab({
  mode,
  adminUid,
  orders,
  fundRequests,
  walletTransactions = [],
  users = [],
  paymentMethods = [],
  onRefresh,
  onToast,
}: Props) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [fundFilter, setFundFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [paymentSubTab, setPaymentSubTab] = useState<'requests' | 'history' | 'settings'>('requests');

  const handleDeliverKey = async (o: OrderRecord) => {
    setBusyId(o.id);
    try {
      const res = await deliverKeyForOrder(o.id);
      if (res.success) {
        onToast('success', `Key delivered for ${o.orderCode}!`);
      } else if (res.outOfStock) {
        onToast('error', `OUT OF STOCK for ${o.panelName} (${o.durationLabel}). Restock keys or refund.`);
      }
      await onRefresh();
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleRefund = async (o: OrderRecord) => {
    if (!window.confirm(`Refund ${formatBDT(o.price)} to ${o.userEmail}'s wallet for ${o.orderCode}?`)) return;
    setBusyId(o.id);
    try {
      await refundOrderToWallet(o.id, 'Refunded by Admin (Order Recovery)');
      onToast('success', `Refunded ${formatBDT(o.price)} to ${o.userEmail}.`);
      await onRefresh();
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewFund = async (req: FundRequestRecord, decision: 'approved' | 'rejected') => {
    const label = decision === 'approved' ? 'APPROVE & CREDIT' : 'REJECT';
    if (!window.confirm(`${label} ${formatBDT(req.amount)} for ${req.userEmail} (${req.methodName} TrxID: ${req.transactionId})?`)) {
      return;
    }
    setBusyId(req.id);
    try {
      await reviewFundRequest(req.id, decision, adminUid, decision === 'rejected' ? 'TrxID could not be verified.' : 'Verified and credited.');
      onToast(
        'success',
        decision === 'approved'
          ? `Approved! Credited ${formatBDT(req.amount)} to ${req.userEmail}.`
          : `Rejected fund request from ${req.userEmail}.`,
      );
      await onRefresh();
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setBusyId(null);
    }
  };

  if (mode === 'funds') {
    const filtered =
      fundFilter === 'all' ? fundRequests : fundRequests.filter((f) => f.status === fundFilter);
    const pendingCount = fundRequests.filter((f) => f.status === 'pending').length;
    const userById = new Map(users.map((u) => [u.uid, u]));

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-2xl font-bold uppercase tracking-wide text-[#0F172A]">
            Payments, History &amp; Settings
          </h2>
          <p className="text-xs text-slate-500">
            Verify bKash, Nagad, Rocket &amp; Upay Transaction IDs, review full payment history,
            and manage enabled payment numbers.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-white border border-slate-200 shadow-sm">
          <button
            type="button"
            onClick={() => setPaymentSubTab('requests')}
            className={`h-8 px-4 rounded-full text-xs font-bold cursor-pointer transition-colors ${
              paymentSubTab === 'requests'
                ? 'bg-[#0A0A0C] text-white'
                : 'text-slate-600 hover:text-[#0A0A0C]'
            }`}
          >
            Fund Requests ({pendingCount > 0 ? `${pendingCount} pending` : fundRequests.length})
          </button>
          <button
            type="button"
            onClick={() => setPaymentSubTab('history')}
            className={`h-8 px-4 rounded-full text-xs font-bold cursor-pointer transition-colors ${
              paymentSubTab === 'history'
                ? 'bg-[#0A0A0C] text-white'
                : 'text-slate-600 hover:text-[#0A0A0C]'
            }`}
          >
            Payment History ({walletTransactions.length})
          </button>
          <button
            type="button"
            onClick={() => setPaymentSubTab('settings')}
            className={`h-8 px-4 rounded-full text-xs font-bold cursor-pointer transition-colors ${
              paymentSubTab === 'settings'
                ? 'bg-[#0A0A0C] text-white'
                : 'text-slate-600 hover:text-[#0A0A0C]'
            }`}
          >
            Payment Settings
          </button>
        </div>

        {paymentSubTab === 'settings' && (
          <PaymentSettingsPanel paymentMethods={paymentMethods} onToast={onToast} />
        )}

        {paymentSubTab === 'history' && (
          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {walletTransactions.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 shadow-sm py-12 text-center text-sm text-slate-500">
                No payment or wallet transactions recorded yet.
              </div>
            ) : (
              walletTransactions.map((tx) => {
                const isCredit = Number(tx.amount) >= 0;
                const owner = userById.get(tx.userId);
                return (
                  <div
                    key={tx.id}
                    className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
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
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-bold text-[#0F172A] break-words">
                          {tx.description}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                          <span className="uppercase font-semibold text-slate-700">
                            {tx.type.replace('_', ' ')}
                          </span>
                          {owner && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="break-all">{owner.email}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatDateTime(tx.createdAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Bal {formatBDT(tx.balanceAfter)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div
                      className={`font-mono text-sm font-black tabular-nums shrink-0 ${
                        isCredit ? 'text-emerald-700' : 'text-rose-700'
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
        )}

        {paymentSubTab === 'requests' && (
          <>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFundFilter(st)}
              className={`min-h-[38px] px-4 rounded-full text-xs font-semibold capitalize whitespace-nowrap cursor-pointer transition-colors ${
                fundFilter === st
                  ? 'bg-[#E50914] text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-[#0F172A]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm py-12 text-center text-sm text-slate-500">
            No {fundFilter === 'all' ? '' : fundFilter} deposit requests.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((req) => (
              <div
                key={req.id}
                className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2">
                    <span className="text-base font-bold text-[#0F172A]">{req.methodName}</span>
                    <span className="font-mono text-base font-bold text-emerald-700 tabular-nums">
                      {formatBDT(req.amount)}
                    </span>
                    <span className="text-xs text-slate-400">·</span>
                    <span
                      className={`text-xs font-semibold uppercase ${
                        req.status === 'approved'
                          ? 'text-emerald-700'
                          : req.status === 'rejected'
                            ? 'text-rose-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-slate-700">
                    {req.userName} ({req.userEmail})
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#0F172A]">
                      TrxID: {req.transactionId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">From: {req.senderNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDateTime(req.createdAt)}</span>
                  </div>
                  {req.note && <p className="text-xs text-slate-500">Customer note: {req.note}</p>}
                </div>

                {req.status === 'pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleReviewFund(req, 'approved')}
                      className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-sm"
                    >
                      {busyId === req.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleReviewFund(req, 'rejected')}
                      className="min-h-[42px] px-4 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <X className="w-4 h-4" />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
          </>
        )}
      </div>
    );
  }

  // Orders & Recovery Mode
  const filteredOrders =
    orderFilter === 'all' ? orders : orders.filter((o) => o.status === orderFilter);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold uppercase tracking-wide text-[#0F172A]">
          Orders &amp; Key Recovery
        </h2>
        <p className="text-xs text-slate-500">
          Deliver available license keys atomically, update statuses, or issue instant wallet
          refunds when needed.
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {(['all', 'processing', 'pending', 'out_of_stock', 'completed', 'cancelled'] as const).map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setOrderFilter(st)}
              className={`min-h-[38px] px-4 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                orderFilter === st
                  ? 'bg-[#E50914] text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-[#0F172A]'
              }`}
            >
              {st === 'all' ? 'All' : ORDER_STATUS_META[st].label}
            </button>
          ),
        )}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm py-12 text-center text-sm text-slate-500">
          No orders matching this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((o) => {
            const st = ORDER_STATUS_META[o.status] || ORDER_STATUS_META.pending;
            return (
              <div
                key={o.id}
                className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2">
                    <span className="font-mono text-xs font-medium text-slate-500">{o.orderCode}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-sm font-bold text-[#0F172A]">{o.panelName}</span>
                    <span className="text-xs text-slate-500">({o.durationLabel})</span>
                    <span className={`text-xs font-semibold ${st.colorClass}`}>· {st.label}</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {o.userName} ({o.userEmail}) ·{' '}
                    <span className="font-mono font-bold text-[#0F172A]">{formatBDT(o.price)}</span> ·{' '}
                    <span className="tabular-nums text-slate-500">{formatDateTime(o.createdAt)}</span>
                  </div>
                  {o.deliveredKeyValue && (
                    <div className="font-mono text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 inline-block break-all">
                      Delivered: {o.deliveredKeyValue}
                    </div>
                  )}
                  {o.refunded && (
                    <div className="text-xs text-amber-700 font-semibold">
                      Refunded to customer wallet
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {o.status !== 'completed' && !o.refunded && (
                    <button
                      type="button"
                      disabled={busyId === o.id}
                      onClick={() => handleDeliverKey(o)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-sm"
                    >
                      {busyId === o.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <KeyRound className="w-3.5 h-3.5" />
                      )}
                      Deliver Key
                    </button>
                  )}

                  {!o.refunded && (
                    <button
                      type="button"
                      disabled={busyId === o.id}
                      onClick={() => handleRefund(o)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Refund
                    </button>
                  )}

                  <select
                    aria-label={`Status for ${o.orderCode}`}
                    value={o.status}
                    onChange={(e) => {
                      updateOrderStatus(o.id, e.target.value as OrderStatus)
                        .then(() => {
                          onToast('success', 'Order status updated.');
                          return onRefresh();
                        })
                        .catch((err) => onToast('error', extractFriendlyError(err)));
                    }}
                    className="min-h-[40px] px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#E50914]"
                  >
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="completed">Completed</option>
                    <option value="out_of_stock">Out of Stock</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="updating">Updating</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
