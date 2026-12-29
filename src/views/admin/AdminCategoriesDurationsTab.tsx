import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import {
  deleteCategory,
  deleteDurationTemplate,
  getPanelPricing,
  saveCategory,
  saveDurationTemplate,
  savePanelPricing,
} from '../../services/shopService';
import {
  type Category,
  type DurationGroup,
  type DurationTemplate,
  type Panel,
  type PanelPricing,
} from '../../types';
import { extractFriendlyError } from '../../utils/format';

interface Props {
  mode: 'categories' | 'pricing';
  categories: Category[];
  durations: DurationTemplate[];
  panels: Panel[];
  selectedPanelId: string;
  onSelectPanelId: (id: string) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function AdminCategoriesDurationsTab({
  mode,
  categories,
  durations,
  panels,
  selectedPanelId,
  onSelectPanelId,
  onToast,
}: Props) {
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder] = useState('1');
  const [savingCat, setSavingCat] = useState(false);

  const [durLabel, setDurLabel] = useState('');
  const [durGroup, setDurGroup] = useState<DurationGroup>('daily');
  const [durHours, setDurHours] = useState('24');
  const [savingDur, setSavingDur] = useState(false);

  const [panelPricing, setPanelPricing] = useState<Record<string, { price: string; enabled: boolean }>>({});
  const [existingPricingMap, setExistingPricingMap] = useState<Record<string, PanelPricing>>({});
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [savingRow, setSavingRow] = useState<string | null>(null);

  const activePanelId = selectedPanelId || panels[0]?.id || '';

  useEffect(() => {
    if (mode !== 'pricing' || !activePanelId) return;
    let cancelled = false;
    setLoadingPrices(true);
    getPanelPricing(activePanelId)
      .then((items) => {
        if (cancelled) return;
        const map: Record<string, PanelPricing> = {};
        const draft: Record<string, { price: string; enabled: boolean }> = {};
        items.forEach((p) => {
          map[p.durationId] = p;
          draft[p.durationId] = { price: String(p.price), enabled: p.isEnabled };
        });
        durations.forEach((d) => {
          if (!draft[d.id]) {
            draft[d.id] = { price: '', enabled: false };
          }
        });
        setExistingPricingMap(map);
        setPanelPricing(draft);
      })
      .catch((err) => {
        if (!cancelled) onToast('error', extractFriendlyError(err));
      })
      .finally(() => {
        if (!cancelled) setLoadingPrices(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, activePanelId, durations, onToast]);

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setSavingCat(true);
    try {
      await saveCategory(null, {
        name: catName,
        description: catDesc || 'Digital panel category.',
        sortOrder: Number(catOrder) || categories.length + 1,
        isActive: true,
      });
      setCatName('');
      setCatDesc('');
      onToast('success', 'Category added!');
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setSavingCat(false);
    }
  };

  const handleAddDuration = async (e: FormEvent) => {
    e.preventDefault();
    if (!durLabel.trim()) return;
    setSavingDur(true);
    try {
      await saveDurationTemplate(null, {
        label: durLabel,
        group: durGroup,
        durationHours: Number(durHours) || 1,
        sortOrder: durations.length + 1,
        isEnabled: true,
      });
      setDurLabel('');
      onToast('success', 'Duration template added!');
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setSavingDur(false);
    }
  };

  const handleSavePriceRow = async (dur: DurationTemplate) => {
    if (!activePanelId) return;
    const draft = panelPricing[dur.id] || { price: '0', enabled: false };
    const numericPrice = Number(draft.price || 0);
    if (draft.enabled && numericPrice <= 0) {
      onToast('error', `Enter a price above ৳0 before enabling ${dur.label}.`);
      return;
    }
    setSavingRow(dur.id);
    try {
      await savePanelPricing(activePanelId, dur, numericPrice, draft.enabled);
      onToast('success', `Saved ${dur.label} price (৳${numericPrice}).`);
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setSavingRow(null);
    }
  };

  if (mode === 'categories') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-2xl font-bold uppercase tracking-wide text-[#0F172A]">
            Category Management
          </h2>
          <p className="text-xs text-slate-500">
            Create custom categories like Android Panel, iPhone Panel, Root, Non-Root, License Key,
            or any new digital service.
          </p>
        </div>

        <form
          onSubmit={handleAddCategory}
          className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">Category Name</span>
            <input
              type="text"
              required
              maxLength={60}
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g. Android Panel"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:border-[#E50914]"
            />
          </label>
          <label className="block space-y-1.5 sm:col-span-2">
            <span className="text-xs font-semibold text-slate-700">Short Description</span>
            <input
              type="text"
              maxLength={240}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Optional description"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:border-[#E50914]"
            />
          </label>
          <button
            type="submit"
            disabled={savingCat}
            className="min-h-[44px] px-4 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {savingCat ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add Category
          </button>
        </form>

        <div className="space-y-2.5">
          {categories.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">No categories yet.</p>
          ) : (
            categories.map((c) => (
              <div
                key={c.id}
                className="rounded-xl bg-white border border-slate-200 shadow-sm p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#0F172A]">{c.name}</div>
                  <div className="text-xs text-slate-500 truncate">
                    {c.description} · {c.isActive ? 'Active' : 'Hidden'}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      saveCategory(c.id, {
                        name: c.name,
                        description: c.description,
                        sortOrder: c.sortOrder,
                        isActive: !c.isActive,
                      }).then(() => onToast('success', 'Category visibility updated.'))
                    }
                    className="min-h-[36px] px-3 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#0F172A] cursor-pointer"
                  >
                    {c.isActive ? 'Hide' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete category "${c.name}"?`)) {
                        deleteCategory(c.id)
                          .then(() => onToast('success', 'Category deleted.'))
                          .catch((err) => onToast('error', extractFriendlyError(err)));
                      }
                    }}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold uppercase tracking-wide text-[#0F172A]">
          Durations &amp; Custom Prices
        </h2>
        <p className="text-xs text-slate-500">
          Configure hourly &amp; daily key durations and set custom BDT prices for each panel. No
          price is hardcoded.
        </p>
      </div>

      <form
        onSubmit={handleAddDuration}
        className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">Duration Label</span>
          <input
            type="text"
            required
            maxLength={40}
            value={durLabel}
            onChange={(e) => setDurLabel(e.target.value)}
            placeholder="e.g. 6 Hours / 30 Days"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:border-[#E50914]"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">Group</span>
          <select
            value={durGroup}
            onChange={(e) => setDurGroup(e.target.value as DurationGroup)}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:border-[#E50914]"
          >
            <option value="hourly">Hourly Key</option>
            <option value="daily">Daily Key</option>
          </select>
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">Total Hours</span>
          <input
            type="number"
            required
            min={1}
            max={87600}
            value={durHours}
            onChange={(e) => setDurHours(e.target.value)}
            placeholder="24"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 text-sm font-mono text-[#0F172A] focus:outline-none focus:border-[#E50914]"
          />
        </label>
        <button
          type="submit"
          disabled={savingDur}
          className="min-h-[44px] px-4 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {savingDur ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Add Duration
        </button>
      </form>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <h3 className="text-lg font-bold uppercase text-[#0F172A]">Custom Price Per Panel</h3>
          <select
            value={activePanelId}
            onChange={(e) => onSelectPanelId(e.target.value)}
            className="min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#E50914]"
          >
            {panels.length === 0 && <option value="">No panels created yet</option>}
            {panels.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {!activePanelId ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            Create a panel in the Panels tab first to set custom prices.
          </p>
        ) : loadingPrices ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-[#E50914]" />
            Loading panel prices...
          </div>
        ) : (
          <div className="space-y-2.5">
            {durations.map((dur) => {
              const draft = panelPricing[dur.id] || { price: '', enabled: false };
              const existing = existingPricingMap[dur.id];
              return (
                <div
                  key={dur.id}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-[140px]">
                    <div className="text-sm font-bold text-[#0F172A]">
                      {dur.label}
                      {dur.labelBn ? (
                        <span className="text-slate-500 font-medium"> · {dur.labelBn}</span>
                      ) : null}
                    </div>
                    <div className="text-[11px] text-slate-500 capitalize tabular-nums">
                      {dur.group} · {dur.durationHours}h · Stock: {existing?.availableStock || 0} /
                      Sold: {existing?.soldStock || 0}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.enabled}
                        onChange={(e) =>
                          setPanelPricing((prev) => ({
                            ...prev,
                            [dur.id]: { ...draft, enabled: e.target.checked },
                          }))
                        }
                        className="w-4 h-4 accent-[#E50914]"
                      />
                      Enabled
                    </label>

                    <div className="relative w-28">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                        ৳
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={1000000}
                        step="any"
                        value={draft.price}
                        onChange={(e) =>
                          setPanelPricing((prev) => ({
                            ...prev,
                            [dur.id]: { ...draft, price: e.target.value },
                          }))
                        }
                        placeholder="0"
                        className="w-full min-h-[38px] pl-7 pr-2.5 rounded-lg bg-white border border-slate-300 text-sm font-mono font-semibold text-[#0F172A] focus:outline-none focus:border-[#E50914]"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={savingRow === dur.id}
                      onClick={() => handleSavePriceRow(dur)}
                      className="min-h-[38px] px-4 rounded-lg bg-[#E50914] hover:bg-[#C40812] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      {savingRow === dur.id ? 'Saving...' : 'Save'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete global duration "${dur.label}"?`)) {
                          deleteDurationTemplate(dur.id)
                            .then(() => onToast('success', 'Duration deleted.'))
                            .catch((err) => onToast('error', extractFriendlyError(err)));
                        }
                      }}
                      aria-label={`Delete ${dur.label}`}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
