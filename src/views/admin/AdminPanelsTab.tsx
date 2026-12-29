import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Loader2, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { deletePanel, savePanel } from '../../services/shopService';
import {
  PANEL_STATUS_META,
  type Category,
  type Panel,
  type PanelStatus,
} from '../../types';
import { compressImageFile, extractFriendlyError, formatBDT } from '../../utils/format';
import { ImageWithFallback } from '../../components/ImageWithFallback';

interface Props {
  panels: Panel[];
  categories: Category[];
  onManagePricing: (panelId: string) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function AdminPanelsTab({ panels, categories, onManagePricing, onToast }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<PanelStatus>('available');
  const [statusMessage, setStatusMessage] = useState('');
  const [featured, setFeatured] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategoryId(categories[0]?.id || '');
    setLogoUrl('');
    setImageUrl('');
    setDescription('');
    setStatus('available');
    setStatusMessage('');
    setFeatured(false);
    setShowForm(false);
  };

  const openNew = () => {
    setEditingId(null);
    setName('');
    setCategoryId(categories[0]?.id || '');
    setLogoUrl('');
    setImageUrl('');
    setDescription('');
    setStatus('available');
    setStatusMessage('');
    setFeatured(false);
    setShowForm(true);
  };

  const openEdit = (p: Panel) => {
    setEditingId(p.id);
    setName(p.name);
    setCategoryId(p.categoryId);
    setLogoUrl(p.logoUrl || '');
    setImageUrl(p.imageUrl || '');
    setDescription(p.description);
    setStatus(p.status);
    setStatusMessage(p.statusMessage || '');
    setFeatured(p.featured);
    setShowForm(true);
  };

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'logo' | 'cover',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl =
        target === 'logo'
          ? await compressImageFile(file, 360, 360, 0.8)
          : await compressImageFile(file, 800, 500, 0.72);
      if (target === 'logo') setLogoUrl(dataUrl);
      else setImageUrl(dataUrl);
      onToast('success', `${target === 'logo' ? 'Logo' : 'Cover image'} ready to save.`);
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === categoryId) || categories[0];
    if (!cat) {
      onToast('error', 'Please create a Category first before adding a Panel.');
      return;
    }
    setSaving(true);
    try {
      await savePanel(editingId, {
        name,
        categoryId: cat.id,
        categoryName: cat.name,
        logoUrl,
        imageUrl,
        description,
        status,
        statusMessage,
        featured,
      });
      onToast('success', editingId ? 'Panel updated!' : 'New panel added!');
      resetForm();
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Panel) => {
    if (!window.confirm(`Delete panel "${p.name}" and its pricing entries?`)) return;
    try {
      await deletePanel(p.id);
      onToast('success', `Deleted "${p.name}".`);
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    }
  };

  const handleQuickStatus = async (p: Panel, nextStatus: PanelStatus) => {
    try {
      await savePanel(p.id, {
        name: p.name,
        categoryId: p.categoryId,
        categoryName: p.categoryName,
        logoUrl: p.logoUrl,
        imageUrl: p.imageUrl,
        description: p.description,
        status: nextStatus,
        statusMessage: p.statusMessage,
        featured: p.featured,
      });
      onToast('success', `${p.name} set to ${PANEL_STATUS_META[nextStatus].label}`);
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold uppercase tracking-wide text-[#0F172A]">
            Panel Management
          </h2>
          <p className="text-xs text-slate-500">
            Add, edit, delete panels, upload logos/images, and control maintenance statuses.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="min-h-[44px] px-5 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Panel
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-[#E50914]/40 shadow-md p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-lg font-bold uppercase text-[#0F172A]">
              {editingId ? 'Edit Panel' : 'Create New Panel'}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="p-2 rounded-full bg-slate-100 text-slate-600 hover:text-[#0F172A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Panel Name</span>
              <input
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Mishkat VIP Root"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm text-[#0F172A] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Category</span>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm text-[#0F172A] focus:outline-none"
              >
                <option value="" disabled>
                  Select category...
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">Description</span>
            <textarea
              required
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Supported devices, features, delivery details..."
              className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm text-[#0F172A] focus:outline-none resize-y"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Panel Logo (Upload or URL)</span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://... or upload"
                  className="flex-1 min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A] focus:outline-none focus:border-[#E50914]"
                />
                <label className="min-h-[42px] px-3 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e, 'logo')}
                  />
                </label>
              </div>
              {logoUrl && (
                <ImageWithFallback
                  src={logoUrl}
                  alt="Logo preview"
                  className="w-12 h-12 rounded-lg object-cover border border-slate-200 mt-1"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Cover Image (Upload or URL)</span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... or upload"
                  className="flex-1 min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A] focus:outline-none focus:border-[#E50914]"
                />
                <label className="min-h-[42px] px-3 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e, 'cover')}
                  />
                </label>
              </div>
              {imageUrl && (
                <ImageWithFallback
                  src={imageUrl}
                  alt="Cover preview"
                  className="w-28 h-16 rounded-lg object-cover border border-slate-200 mt-1"
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Availability Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PanelStatus)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] text-sm text-[#0F172A] focus:outline-none"
              >
                <option value="available">AVAILABLE</option>
                <option value="maintenance">UNDER MAINTENANCE</option>
                <option value="updating">PANEL UPDATING</option>
                <option value="unavailable">TEMPORARILY UNAVAILABLE</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Maintenance / Status Message (Optional)
              </span>
              <input
                type="text"
                maxLength={200}
                value={statusMessage}
                onChange={(e) => setStatusMessage(e.target.value)}
                placeholder="e.g. Updating for latest patch, back at 8 PM"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] text-sm text-[#0F172A] focus:outline-none"
              />
            </label>
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="w-4 h-4 accent-[#E50914]"
            />
            Mark as Featured panel
          </label>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving || uploading}
              className="min-h-[44px] px-6 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {(saving || uploading) && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingId ? 'Save Changes' : 'Create Panel'}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[44px] px-5 rounded-full bg-slate-100 text-slate-700 text-sm font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {panels.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-700">No panels created yet.</p>
          <p className="text-xs text-slate-500">
            Click &ldquo;Add Panel&rdquo; above to create your first digital panel.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {panels.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <ImageWithFallback
                  src={p.logoUrl || p.imageUrl}
                  alt={p.name}
                  className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                />
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-x-2">
                    <h3 className="text-base font-bold text-[#0F172A] font-sans truncate">
                      {p.name}
                    </h3>
                    {p.featured && (
                      <span className="text-xs font-bold text-[#E50914]">· Featured</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                    <span>{p.categoryName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                      From {formatBDT(p.minPrice)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-600 font-semibold tabular-nums">
                      {p.totalAvailableStock} available
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{p.totalSoldStock} sold</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  aria-label={`Status for ${p.name}`}
                  value={p.status}
                  onChange={(e) => handleQuickStatus(p, e.target.value as PanelStatus)}
                  className="min-h-[38px] px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#E50914]"
                >
                  <option value="available">Available</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="updating">Updating</option>
                  <option value="unavailable">Unavailable</option>
                </select>
                <button
                  type="button"
                  onClick={() => onManagePricing(p.id)}
                  className="min-h-[38px] px-3.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-xs font-bold text-white cursor-pointer"
                >
                  Set Prices
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  aria-label={`Edit ${p.name}`}
                  className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[#0F172A] cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  aria-label={`Delete ${p.name}`}
                  className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
