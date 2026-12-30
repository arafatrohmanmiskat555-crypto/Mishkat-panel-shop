import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, Clock, Loader2, Plus, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import {
  addLicenseKeysBulk,
  deleteLicenseKey,
  fetchLicenseKeys,
  saveDurationTemplate,
  updateLicenseKey,
} from '../../services/shopService';
import {
  type DurationGroup,
  type DurationTemplate,
  type KeyStatus,
  type LicenseKeyRecord,
  type Panel,
  type UserKeyRecord,
  type UserProfile,
} from '../../types';
import { extractFriendlyError, formatDateTime } from '../../utils/format';

interface QuickDurationPreset {
  key: string;
  shortLabel: string;
  label: string;
  labelBn: string;
  group: DurationGroup;
  durationHours: number;
  sortOrder: number;
}

const HOURLY_PRESETS: QuickDurationPreset[] = [
  { key: 'hourly_1h', shortLabel: '1h', label: '1 Hour', labelBn: '১ ঘণ্টা', group: 'hourly', durationHours: 1, sortOrder: 1 },
  { key: 'hourly_2h', shortLabel: '2h', label: '2 Hours', labelBn: '২ ঘণ্টা', group: 'hourly', durationHours: 2, sortOrder: 2 },
  { key: 'hourly_3h', shortLabel: '3h', label: '3 Hours', labelBn: '৩ ঘণ্টা', group: 'hourly', durationHours: 3, sortOrder: 3 },
  { key: 'hourly_6h', shortLabel: '6h', label: '6 Hours', labelBn: '৬ ঘণ্টা', group: 'hourly', durationHours: 6, sortOrder: 4 },
  { key: 'hourly_12h', shortLabel: '12h', label: '12 Hours', labelBn: '১২ ঘণ্টা', group: 'hourly', durationHours: 12, sortOrder: 5 },
  { key: 'hourly_24h', shortLabel: '24h', label: '24 Hours', labelBn: '২৪ ঘণ্টা', group: 'hourly', durationHours: 24, sortOrder: 6 },
];

const DAILY_PRESETS: QuickDurationPreset[] = [
  { key: 'daily_24h', shortLabel: '1d', label: '1 Day', labelBn: '১ দিন', group: 'daily', durationHours: 24, sortOrder: 7 },
  { key: 'daily_72h', shortLabel: '3d', label: '3 Days', labelBn: '৩ দিন', group: 'daily', durationHours: 72, sortOrder: 8 },
  { key: 'daily_168h', shortLabel: '7d', label: '7 Days', labelBn: '৭ দিন', group: 'daily', durationHours: 168, sortOrder: 9 },
  { key: 'daily_360h', shortLabel: '15d', label: '15 Days', labelBn: '১৫ দিন', group: 'daily', durationHours: 360, sortOrder: 10 },
  { key: 'daily_720h', shortLabel: '30d', label: '30 Days', labelBn: '৩০ দিন', group: 'daily', durationHours: 720, sortOrder: 11 },
];

const ALL_PRESETS: QuickDurationPreset[] = [...HOURLY_PRESETS, ...DAILY_PRESETS];

interface Props {
  panels: Panel[];
  durations: DurationTemplate[];
  userKeys?: UserKeyRecord[];
  users?: UserProfile[];
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function AdminKeysTab({
  panels,
  durations,
  userKeys = [],
  users = [],
  onToast,
}: Props) {
  const [keysSubTab, setKeysSubTab] = useState<'vault' | 'purchased'>('vault');
  const [panelId, setPanelId] = useState(panels[0]?.id || '');
  const [durationId, setDurationId] = useState(durations[0]?.id || '');
  const [bulkText, setBulkText] = useState('');
  const [notes, setNotes] = useState('');
  const [keys, setKeys] = useState<LicenseKeyRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | KeyStatus>('all');
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [creatingKey, setCreatingKey] = useState<string | null>(null);
  const [seedingAll, setSeedingAll] = useState(false);

  const activePanelId = panelId || panels[0]?.id || '';
  const activeDurationId = durationId || durations[0]?.id || '';

  const findMatchingDuration = useCallback(
    (preset: QuickDurationPreset): DurationTemplate | undefined =>
      durations.find((d) => d.id === preset.key) ||
      durations.find((d) => d.group === preset.group && d.durationHours === preset.durationHours),
    [durations],
  );

  const handleSelectPreset = async (preset: QuickDurationPreset) => {
    const existing = findMatchingDuration(preset);
    if (existing) {
      setDurationId(existing.id);
      return;
    }
    setCreatingKey(preset.key);
    try {
      const createdId = await saveDurationTemplate(preset.key, {
        label: preset.label,
        labelBn: preset.labelBn,
        group: preset.group,
        durationHours: preset.durationHours,
        sortOrder: preset.sortOrder,
        isEnabled: true,
      });
      setDurationId(createdId);
      onToast('success', `${preset.label} (${preset.labelBn}) enabled & selected!`);
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setCreatingKey(null);
    }
  };

  const handleEnableAllStandardDurations = async () => {
    setSeedingAll(true);
    try {
      let created = 0;
      for (const preset of ALL_PRESETS) {
        if (!findMatchingDuration(preset)) {
          await saveDurationTemplate(preset.key, {
            label: preset.label,
            labelBn: preset.labelBn,
            group: preset.group,
            durationHours: preset.durationHours,
            sortOrder: preset.sortOrder,
            isEnabled: true,
          });
          created += 1;
        }
      }
      if (created > 0) {
        onToast('success', `Enabled ${created} standard duration${created === 1 ? '' : 's'}!`);
      } else {
        onToast('info', 'All standard durations (1h–24h & 1d–30d) are already enabled.');
      }
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setSeedingAll(false);
    }
  };

  const missingCount = ALL_PRESETS.filter((p) => !findMatchingDuration(p)).length;

  const loadKeys = useCallback(async () => {
    if (!activePanelId) return;
    setLoading(true);
    try {
      const items = await fetchLicenseKeys(activePanelId, activeDurationId || undefined);
      setKeys(items);
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [activePanelId, activeDurationId, onToast]);

  useEffect(() => {
    loadKeys();
  }, [loadKeys]);

  const handleBulkAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!activePanelId || !activeDurationId) {
      onToast('error', 'Select both a Panel and a Duration first.');
      return;
    }
    setAdding(true);
    try {
      const count = await addLicenseKeysBulk(activePanelId, activeDurationId, bulkText, notes);
      setBulkText('');
      setNotes('');
      onToast('success', `Added ${count} license ${count === 1 ? 'key' : 'keys'} and synced stock!`);
      await loadKeys();
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (k: LicenseKeyRecord) => {
    if (!window.confirm('Delete this license key permanently?')) return;
    try {
      await deleteLicenseKey(k.id, k.panelId, k.durationId);
      onToast('success', 'Key deleted and stock updated.');
      await loadKeys();
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    }
  };

  const handleToggleStatus = async (k: LicenseKeyRecord, status: KeyStatus) => {
    try {
      await updateLicenseKey(k.id, k.panelId, k.durationId, {
        keyValue: k.keyValue,
        status,
        notes: k.notes || '',
      });
      onToast('success', `Key marked as ${status}.`);
      await loadKeys();
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    }
  };

  const availableCount = keys.filter((k) => k.status === 'available').length;
  const soldCount = keys.filter((k) => k.status === 'sold').length;
  const revokedCount = keys.filter((k) => k.status === 'revoked').length;
  const filtered = statusFilter === 'all' ? keys : keys.filter((k) => k.status === statusFilter);
  const userById = new Map(users.map((u) => [u.uid, u]));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold uppercase tracking-wide text-[#0F172A]">
            License Key Vault &amp; Stock
          </h2>
          <p className="text-xs text-slate-500">
            Add single or bulk license keys per Panel &amp; Duration, or inspect all delivered
            customer keys.
          </p>
        </div>
        <button
          type="button"
          onClick={loadKeys}
          className="min-h-[40px] px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0F172A] shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Stock
        </button>
      </div>

      {/* Vault vs Purchased Keys Toggle */}
      <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white border border-slate-200 shadow-sm">
        <button
          type="button"
          onClick={() => setKeysSubTab('vault')}
          className={`h-8 px-4 rounded-full text-xs font-bold cursor-pointer transition-colors ${
            keysSubTab === 'vault'
              ? 'bg-[#0A0A0C] text-white'
              : 'text-slate-600 hover:text-[#0A0A0C]'
          }`}
        >
          Key Vault
        </button>
        <button
          type="button"
          onClick={() => setKeysSubTab('purchased')}
          className={`h-8 px-4 rounded-full text-xs font-bold cursor-pointer transition-colors ${
            keysSubTab === 'purchased'
              ? 'bg-[#0A0A0C] text-white'
              : 'text-slate-600 hover:text-[#0A0A0C]'
          }`}
        >
          Purchased Keys ({userKeys.length})
        </button>
      </div>

      {keysSubTab === 'purchased' ? (
        userKeys.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm py-12 text-center text-sm text-slate-500">
            No purchased license keys found yet.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {userKeys.map((uk) => {
              const owner = userById.get(uk.userId);
              return (
                <div
                  key={uk.id}
                  className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {uk.orderCode}
                      </span>
                      <span className="text-sm font-black text-[#0F172A]">{uk.panelName}</span>
                      <span className="text-xs font-semibold text-slate-600">
                        ({uk.durationLabel})
                      </span>
                    </div>
                    <span
                      className={`text-xs font-bold uppercase ${
                        uk.revoked ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {uk.revoked ? 'Revoked' : 'Delivered'}
                    </span>
                  </div>
                  <div className="font-mono text-xs sm:text-sm font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5 break-all">
                    {uk.licenseKey}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 tabular-nums">
                    {owner && (
                      <>
                        <span className="font-semibold text-slate-700">
                          {owner.displayName} ({owner.email})
                        </span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span>Bought: {formatDateTime(uk.purchasedAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>Expires: {formatDateTime(uk.expiresAt)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <>

      {/* Selector & Stock Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <select
          value={activePanelId}
          onChange={(e) => setPanelId(e.target.value)}
          className="min-h-[46px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-[#0F172A] font-medium shadow-sm focus:outline-none focus:border-[#E50914]"
        >
          {panels.length === 0 && <option value="">No panels yet</option>}
          {panels.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={activeDurationId}
          onChange={(e) => setDurationId(e.target.value)}
          className="min-h-[46px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-[#0F172A] font-medium shadow-sm focus:outline-none focus:border-[#E50914]"
        >
          {durations.length === 0 && <option value="">No durations yet</option>}
          {durations.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label} ({d.group})
            </option>
          ))}
        </select>

        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 flex items-center justify-between shadow-sm">
          <span className="text-xs font-medium text-emerald-700">Available</span>
          <span className="font-mono text-lg font-bold text-emerald-700 tabular-nums">
            {availableCount}
          </span>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 px-4 py-2.5 flex items-center justify-between shadow-sm">
          <span className="text-xs font-medium text-slate-500">Sold</span>
          <span className="font-mono text-lg font-bold text-[#0F172A] tabular-nums">{soldCount}</span>
        </div>

        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 flex items-center justify-between shadow-sm">
          <span className="text-xs font-medium text-rose-700">Revoked</span>
          <span className="font-mono text-lg font-bold text-rose-700 tabular-nums">
            {revokedCount}
          </span>
        </div>
      </div>

      {/* Quick Duration Selection: Hourly (1,2,3,6,12,24h) & Daily (1,3,7,15,30d) */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-extrabold uppercase tracking-wide text-[#0F172A]">
            Quick Select Duration (ঘণ্টা ও দিন)
          </div>
          {missingCount > 0 && (
            <button
              type="button"
              disabled={seedingAll}
              onClick={handleEnableAllStandardDurations}
              className="h-8 px-3 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[#E50914] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {seedingAll ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              Enable All ({missingCount} missing)
            </button>
          )}
        </div>

        {/* Hourly Row */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-slate-500 inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#E50914]" />
            <span>Hourly (ঘণ্টা): 1, 2, 3, 6, 12, 24</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {HOURLY_PRESETS.map((preset) => {
              const matched = findMatchingDuration(preset);
              const isSelected = matched && matched.id === activeDurationId;
              const isBusy = creatingKey === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  disabled={Boolean(creatingKey)}
                  onClick={() => handleSelectPreset(preset)}
                  className={`h-9 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60 ${
                    isSelected
                      ? 'bg-[#E50914] text-white shadow-sm'
                      : matched
                        ? 'bg-slate-50 hover:bg-rose-50 border border-slate-300 text-[#0F172A]'
                        : 'bg-white hover:bg-rose-50 border border-dashed border-rose-300 text-rose-700'
                  }`}
                >
                  {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{preset.labelBn}</span>
                  <span className="opacity-75 font-mono text-[10px]">({preset.shortLabel})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Row */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-slate-500 inline-flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5 text-[#0F172A]" />
            <span>Daily (দিন): 1, 3, 7, 15, 30</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {DAILY_PRESETS.map((preset) => {
              const matched = findMatchingDuration(preset);
              const isSelected = matched && matched.id === activeDurationId;
              const isBusy = creatingKey === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  disabled={Boolean(creatingKey)}
                  onClick={() => handleSelectPreset(preset)}
                  className={`h-9 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60 ${
                    isSelected
                      ? 'bg-[#0F172A] text-white shadow-sm'
                      : matched
                        ? 'bg-slate-50 hover:bg-slate-100 border border-slate-300 text-[#0F172A]'
                        : 'bg-white hover:bg-slate-100 border border-dashed border-slate-400 text-slate-700'
                  }`}
                >
                  {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{preset.labelBn}</span>
                  <span className="opacity-75 font-mono text-[10px]">({preset.shortLabel})</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Add Bulk Keys Form */}
      <form
        onSubmit={handleBulkAdd}
        className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold uppercase text-[#0F172A]">
            Add License Keys (One Per Line)
          </h3>
          <span className="text-xs text-slate-500">Duplicate lines automatically removed</span>
        </div>
        <textarea
          rows={4}
          required
          value={bulkText}
          onChange={(e) => setBulkText(e.target.value)}
          placeholder={'MPS-XXXX-1111-AAAA\nMPS-XXXX-2222-BBBB\nMPS-XXXX-3333-CCCC'}
          className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#E50914] font-mono text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
        />
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            maxLength={200}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional batch note (e.g. Batch Dec 2026)"
            className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#E50914]"
          />
          <button
            type="submit"
            disabled={adding || !activePanelId || !activeDurationId}
            className="min-h-[44px] px-5 rounded-xl bg-[#E50914] hover:bg-[#c90710] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap shadow-sm"
          >
            {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add Keys to Stock
          </button>
        </div>
      </form>

      {/* Filter & Key List */}
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'available', 'sold', 'revoked'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`min-h-[36px] px-4 rounded-full text-xs font-semibold capitalize cursor-pointer transition-colors ${
              statusFilter === st
                ? 'bg-[#E50914] text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-[#0F172A]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-[#E50914]" />
          Loading key vault...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm py-10 text-center text-sm text-slate-500">
          No keys found for this panel, duration, and filter.
        </div>
      ) : (
        <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
          {filtered.map((k) => (
            <div
              key={k.id}
              className="rounded-xl bg-white border border-slate-200 shadow-sm px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="font-mono text-sm font-semibold text-[#0F172A] break-all">
                  {k.keyValue}
                </div>
                <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                  <span
                    className={`uppercase font-semibold ${
                      k.status === 'available'
                        ? 'text-emerald-700'
                        : k.status === 'sold'
                          ? 'text-sky-700'
                          : 'text-rose-700'
                    }`}
                  >
                    {k.status}
                  </span>
                  {k.soldToEmail && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Sold to {k.soldToEmail}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatDateTime(k.soldAt || k.createdAt)}</span>
                  {k.notes && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{k.notes}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {k.status === 'available' && (
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(k, 'revoked')}
                    className="min-h-[34px] px-3 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-semibold text-amber-800 cursor-pointer"
                  >
                    Revoke
                  </button>
                )}
                {k.status === 'revoked' && (
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(k, 'available')}
                    className="min-h-[34px] px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-semibold text-emerald-800 cursor-pointer"
                  >
                    Restore
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(k)}
                  aria-label="Delete key"
                  className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
        </>
      )}
    </div>
  );
}
