import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import {
  addLicenseKeysBulk,
  deleteLicenseKey,
  fetchLicenseKeys,
  updateLicenseKey,
} from '../../services/shopService';
import {
  type DurationTemplate,
  type KeyStatus,
  type LicenseKeyRecord,
  type Panel,
} from '../../types';
import { extractFriendlyError, formatDateTime } from '../../utils/format';

interface Props {
  panels: Panel[];
  durations: DurationTemplate[];
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function AdminKeysTab({ panels, durations, onToast }: Props) {
  const [panelId, setPanelId] = useState(panels[0]?.id || '');
  const [durationId, setDurationId] = useState(durations[0]?.id || '');
  const [bulkText, setBulkText] = useState('');
  const [notes, setNotes] = useState('');
  const [keys, setKeys] = useState<LicenseKeyRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | KeyStatus>('all');
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  const activePanelId = panelId || panels[0]?.id || '';
  const activeDurationId = durationId || durations[0]?.id || '';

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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold uppercase tracking-wide text-[#0F172A]">
            License Key Vault &amp; Stock
          </h2>
          <p className="text-xs text-slate-500">
            Add single or bulk license keys per Panel &amp; Duration. Sold keys are removed from
            available stock automatically.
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
    </div>
  );
}
