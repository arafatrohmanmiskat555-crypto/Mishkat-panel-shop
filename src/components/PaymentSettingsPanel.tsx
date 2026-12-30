import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import {
  deletePaymentMethod,
  savePaymentMethodsBatch,
  upsertPaymentMethod,
} from '../services/shopService';
import { type PaymentAccountType, type PaymentMethod } from '../types';
import { extractFriendlyError, slugify } from '../utils/format';
import { PaymentGatewayLogo } from './PaymentGatewayLogo';

interface DraftGateway {
  id: string;
  name: string;
  accountNumber: string;
  accountType: PaymentAccountType;
  instructions: string;
  accentColor: string;
  isEnabled: boolean;
  sortOrder: number;
  isCore: boolean;
  existsInDb: boolean;
}

const CORE_GATEWAYS: Omit<DraftGateway, 'existsInDb'>[] = [
  {
    id: 'bkash',
    name: 'bKash',
    accountNumber: '',
    accountType: 'Personal',
    instructions:
      'Send Money to the bKash number above, then submit your Sender Number and Transaction ID (TrxID) for verification.',
    accentColor: '#E2136E',
    isEnabled: true,
    sortOrder: 1,
    isCore: true,
  },
  {
    id: 'nagad',
    name: 'Nagad',
    accountNumber: '',
    accountType: 'Personal',
    instructions:
      'Send Money to the Nagad number above and enter your exact Sender Number and Transaction ID below.',
    accentColor: '#F6921E',
    isEnabled: true,
    sortOrder: 2,
    isCore: true,
  },
  {
    id: 'upay',
    name: 'Upay',
    accountNumber: '',
    accountType: 'Personal',
    instructions:
      'Send Money via Upay and provide your Sender Number and Transaction ID to verify wallet credit.',
    accentColor: '#0093D0',
    isEnabled: true,
    sortOrder: 3,
    isCore: true,
  },
  {
    id: 'rocket',
    name: 'Rocket',
    accountNumber: '',
    accountType: 'Personal',
    instructions:
      'Send Money via Rocket and submit the Transaction ID along with your Rocket mobile number.',
    accentColor: '#8C3494',
    isEnabled: false,
    sortOrder: 4,
    isCore: false,
  },
];

function buildDraftList(existing: PaymentMethod[]): DraftGateway[] {
  const usedIds = new Set<string>();
  const result: DraftGateway[] = [];

  for (const core of CORE_GATEWAYS) {
    const match = existing.find(
      (m) =>
        m.id.toLowerCase() === core.id ||
        m.name.trim().toLowerCase() === core.name.toLowerCase(),
    );
    if (match) {
      usedIds.add(match.id);
      result.push({
        id: match.id,
        name: match.name,
        accountNumber: match.accountNumber || '',
        accountType: match.accountType || core.accountType,
        instructions: match.instructions || core.instructions,
        accentColor: match.accentColor || core.accentColor,
        isEnabled: Boolean(match.isEnabled),
        sortOrder: match.sortOrder ?? core.sortOrder,
        isCore: core.id === 'bkash' || core.id === 'nagad' || core.id === 'upay',
        existsInDb: true,
      });
    } else if (core.id !== 'rocket') {
      // Always show bKash, Nagad, and Upay even on a fresh database
      result.push({ ...core, existsInDb: false });
    } else {
      result.push({ ...core, existsInDb: false });
    }
  }

  // Keep any additional custom payment methods untouched
  const extras = existing
    .filter((m) => !usedIds.has(m.id))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  extras.forEach((m, idx) => {
    result.push({
      id: m.id,
      name: m.name,
      accountNumber: m.accountNumber || '',
      accountType: m.accountType || 'Personal',
      instructions: m.instructions || '',
      accentColor: m.accentColor || '#E50914',
      isEnabled: Boolean(m.isEnabled),
      sortOrder: m.sortOrder ?? 10 + idx,
      isCore: false,
      existsInDb: true,
    });
  });

  return result;
}

interface Props {
  paymentMethods: PaymentMethod[];
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function PaymentSettingsPanel({ paymentMethods, onToast }: Props) {
  const [drafts, setDrafts] = useState<DraftGateway[]>(() => buildDraftList(paymentMethods));
  const [dirty, setDirty] = useState(false);
  const [savingAll, setSavingAll] = useState(false);

  // Add custom gateway state
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customNumber, setCustomNumber] = useState('');
  const [customType, setCustomType] = useState<PaymentAccountType>('Personal');
  const [customColor, setCustomColor] = useState('#E50914');
  const [addingCustom, setAddingCustom] = useState(false);

  // Keep drafts synced with Firestore unless admin has unsaved edits
  useEffect(() => {
    if (!dirty) {
      setDrafts(buildDraftList(paymentMethods));
    }
  }, [paymentMethods, dirty]);

  const updateDraft = (id: string, patch: Partial<DraftGateway>) => {
    setDirty(true);
    setDrafts((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleSaveAll = async (e: FormEvent) => {
    e.preventDefault();
    for (const item of drafts) {
      if (item.isEnabled && item.accountNumber.trim().length < 5) {
        onToast('error', `${item.name} is enabled — please enter a valid payment number first.`);
        return;
      }
    }

    setSavingAll(true);
    try {
      // Save every core/enabled gateway or gateway that already exists in DB
      const toSave = drafts.filter(
        (d) => d.existsInDb || d.isCore || d.isEnabled || d.accountNumber.trim().length > 0,
      );
      await savePaymentMethodsBatch(
        toSave.map((item, idx) => ({
          id: item.id,
          name: item.name,
          accountNumber: item.accountNumber.trim(),
          accountType: item.accountType,
          instructions:
            item.instructions.trim() ||
            `Send Money to the ${item.name} number above and submit your Sender Number and TrxID.`,
          accentColor: item.accentColor,
          isEnabled: item.isEnabled,
          sortOrder: item.sortOrder || idx + 1,
        })),
      );
      setDirty(false);
      onToast('success', 'Payment Settings saved to Firebase!');
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setSavingAll(false);
    }
  };

  const handleAddCustom = async (e: FormEvent) => {
    e.preventDefault();
    if (!customName.trim() || customNumber.trim().length < 5) {
      onToast('error', 'Enter a gateway name and valid account number.');
      return;
    }
    setAddingCustom(true);
    try {
      await upsertPaymentMethod(slugify(customName) || null, {
        name: customName,
        accountNumber: customNumber,
        accountType: customType,
        instructions: 'Send Money and submit your Sender Number and TrxID.',
        accentColor: customColor,
        isEnabled: true,
        sortOrder: drafts.length + 1,
      });
      setCustomName('');
      setCustomNumber('');
      setShowCustomForm(false);
      setDirty(false);
      onToast('success', 'Custom payment gateway added!');
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setAddingCustom(false);
    }
  };

  const handleDeleteExtra = async (item: DraftGateway) => {
    if (!window.confirm(`Delete ${item.name} payment gateway?`)) return;
    try {
      await deletePaymentMethod(item.id);
      setDirty(false);
      onToast('success', `${item.name} removed.`);
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    }
  };

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg sm:text-xl font-black uppercase tracking-wide text-[#0F172A]">
            Payment Settings
          </h3>
          <p className="text-xs text-slate-500">
            Enable or disable bKash, Nagad, Upay (and Rocket) and set separate payment numbers.
            Customers only see enabled methods in Add Fund.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCustomForm((prev) => !prev)}
          className="h-9 px-3.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0F172A] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Custom
        </button>
      </div>

      <form onSubmit={handleSaveAll} className="space-y-3">
        {drafts.map((gw) => (
          <div
            key={gw.id}
            className={`rounded-2xl border p-3.5 sm:p-4 space-y-3 transition-colors ${
              gw.isEnabled
                ? 'bg-slate-50/70 border-slate-200'
                : 'bg-slate-100/60 border-slate-200/80 opacity-85'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <PaymentGatewayLogo name={gw.name} accentColor={gw.accentColor} size="sm" />
                <div>
                  <div className="text-sm font-black text-[#0F172A] leading-tight">{gw.name}</div>
                  <div className="text-[10px] font-semibold text-slate-500">
                    {gw.isEnabled ? 'Visible to customers' : 'Hidden from customers'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={gw.isEnabled}
                  onClick={() => updateDraft(gw.id, { isEnabled: !gw.isEnabled })}
                  className={`h-8 px-3.5 rounded-full text-xs font-extrabold cursor-pointer transition-colors ${
                    gw.isEnabled
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-300 text-slate-700'
                  }`}
                >
                  {gw.isEnabled ? 'Enabled' : 'Disabled'}
                </button>

                {!gw.isCore && gw.existsInDb && (
                  <button
                    type="button"
                    onClick={() => handleDeleteExtra(gw)}
                    aria-label={`Delete ${gw.name}`}
                    className="w-8 h-8 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label className="sm:col-span-2 block space-y-1">
                <span className="text-[11px] font-bold text-slate-600">
                  {gw.name} Payment Number
                </span>
                <input
                  type="text"
                  maxLength={40}
                  value={gw.accountNumber}
                  onChange={(e) => updateDraft(gw.id, { accountNumber: e.target.value })}
                  placeholder={`Enter ${gw.name} number (e.g. 01XXXXXXXXX)`}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-white border border-slate-200 font-mono text-sm font-bold text-[#0F172A] focus:outline-none focus:border-[#E50914]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-slate-600">Account Type</span>
                <select
                  value={gw.accountType}
                  onChange={(e) =>
                    updateDraft(gw.id, { accountType: e.target.value as PaymentAccountType })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#E50914]"
                >
                  <option value="Personal">Personal</option>
                  <option value="Merchant">Merchant</option>
                  <option value="Agent">Agent</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-slate-600">
                Customer Instructions (Optional)
              </span>
              <input
                type="text"
                maxLength={500}
                value={gw.instructions}
                onChange={(e) => updateDraft(gw.id, { instructions: e.target.value })}
                placeholder={`Instructions shown under ${gw.name}`}
                className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-[#0F172A] focus:outline-none focus:border-[#E50914]"
              />
            </label>
          </div>
        ))}

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-medium text-slate-500 inline-flex items-center gap-1.5">
            {dirty ? (
              <span className="text-amber-700 font-bold">Unsaved changes — click Save Settings</span>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Synced with Firebase</span>
              </>
            )}
          </div>

          <button
            type="submit"
            disabled={savingAll}
            className="min-h-[46px] px-6 rounded-full bg-gradient-to-b from-[#FF1E27] to-[#C40812] hover:brightness-110 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shadow-md shadow-[#E50914]/25"
          >
            {savingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Settings
          </button>
        </div>
      </form>

      {showCustomForm && (
        <form
          onSubmit={handleAddCustom}
          className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end"
        >
          <input
            type="text"
            required
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Gateway Name"
            className="min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
          />
          <input
            type="text"
            required
            value={customNumber}
            onChange={(e) => setCustomNumber(e.target.value)}
            placeholder="Account Number"
            className="min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-[#0F172A] focus:bg-white focus:outline-none focus:border-[#E50914]"
          />
          <select
            value={customType}
            onChange={(e) => setCustomType(e.target.value as PaymentAccountType)}
            className="min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-[#0F172A]"
          >
            <option value="Personal">Personal</option>
            <option value="Merchant">Merchant</option>
            <option value="Agent">Agent</option>
          </select>
          <input
            type="color"
            aria-label="Accent color"
            value={customColor}
            onChange={(e) => setCustomColor(e.target.value)}
            className="min-h-[42px] w-full rounded-xl bg-slate-50 border border-slate-200 p-1 cursor-pointer"
          />
          <button
            type="submit"
            disabled={addingCustom}
            className="min-h-[42px] px-4 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {addingCustom ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Add Gateway
          </button>
        </form>
      )}
    </div>
  );
}
