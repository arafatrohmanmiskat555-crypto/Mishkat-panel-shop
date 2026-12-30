import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { type UploadTask } from 'firebase/storage';
import {
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  Cpu,
  FolderDown,
  Loader2,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { deletePanel, savePanel } from '../../services/shopService';
import {
  PANEL_STATUS_META,
  type Category,
  type Panel,
  type PanelStatus,
  type PlatformTag,
  type ProductDetails,
  type ProductExtraLink,
  type RootTag,
  type SetupOption,
  type SetupOptionColor,
  type SetupOptionType,
} from '../../types';
import { compressImageFile, extractFriendlyError, formatBDT, safeId } from '../../utils/format';
import {
  formatFileSize,
  MAX_SETUP_FILE_BYTES,
  startSetupFileUpload,
  type UploadProgressInfo,
} from '../../utils/storageUpload';
import { ImageWithFallback } from '../../components/ImageWithFallback';

interface Props {
  panels: Panel[];
  categories: Category[];
  onManagePricing: (panelId: string) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

type EditorSection = 'basic' | 'setup' | 'details';

const QUICK_OPTION_PRESETS: {
  type: SetupOptionType;
  label: string;
  title: string;
  icon: string;
  color: SetupOptionColor;
}[] = [
  { type: 'video', label: 'Setup Video', title: 'Setup Video Tutorial', icon: 'video', color: 'red' },
  { type: 'telegram', label: 'Telegram', title: 'Join Telegram Channel', icon: 'telegram', color: 'sky' },
  { type: 'apk', label: 'Updated APK / File', title: 'Download Updated APK', icon: 'apk', color: 'purple' },
  { type: 'website', label: 'Download Website', title: 'Download From Website', icon: 'website', color: 'blue' },
  { type: 'guide', label: 'Setup Guide', title: 'Setup Instructions Guide', icon: 'guide', color: 'navy' },
  { type: 'details', label: 'Product Details', title: 'Full Product Details', icon: 'details', color: 'emerald' },
  { type: 'custom', label: 'Custom Option', title: 'Custom Link / File', icon: 'link', color: 'blue' },
];

const ICON_OPTIONS = [
  { value: 'video', label: 'Video (Play)' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'apk', label: 'Download / APK' },
  { value: 'file', label: 'File Archive' },
  { value: 'website', label: 'Website / Globe' },
  { value: 'guide', label: 'Guide / Book' },
  { value: 'details', label: 'Info / Details' },
  { value: 'shield', label: 'Shield' },
  { value: 'wrench', label: 'Wrench / Setup' },
  { value: 'link', label: 'Link' },
];

const COLOR_OPTIONS: { value: SetupOptionColor; label: string; swatch: string }[] = [
  { value: 'red', label: 'Red (Video)', swatch: 'bg-[#E50914]' },
  { value: 'purple', label: 'Purple (APK)', swatch: 'bg-[#7C3AED]' },
  { value: 'blue', label: 'Blue (Website)', swatch: 'bg-[#2563EB]' },
  { value: 'sky', label: 'Sky (Telegram)', swatch: 'bg-[#0284C7]' },
  { value: 'emerald', label: 'Green (Details)', swatch: 'bg-[#059669]' },
  { value: 'navy', label: 'Navy (Guide)', swatch: 'bg-[#0F172A]' },
];

function emptyDetails(): ProductDetails {
  return {
    usage: '',
    features: '',
    howToUse: '',
    supportedDevices: '',
    androidVersion: '',
    iosCompatibility: '',
    importantInstructions: '',
    videoUrl: '',
    screenshots: [],
    extraLinks: [],
  };
}

export function AdminPanelsTab({ panels, categories, onManagePricing, onToast }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [section, setSection] = useState<EditorSection>('basic');

  // Basic + Multi-Category + Compatibility
  const [name, setName] = useState('');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [platformTags, setPlatformTags] = useState<PlatformTag[]>([]);
  const [rootTags, setRootTags] = useState<RootTag[]>([]);
  const [verified, setVerified] = useState(true);
  const [logoUrl, setLogoUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<PanelStatus>('available');
  const [statusMessage, setStatusMessage] = useState('');
  const [featured, setFeatured] = useState(false);

  // Setup Options
  const [setupOptions, setSetupOptions] = useState<SetupOption[]>([]);

  // Rich Product Details
  const [details, setDetails] = useState<ProductDetails>(emptyDetails());
  const [screenshotUrlInput, setScreenshotUrlInput] = useState('');
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgressMap, setUploadProgressMap] = useState<
    Record<string, UploadProgressInfo & { fileName: string }>
  >({});
  const uploadTasksRef = useRef<Record<string, UploadTask | undefined>>({});
  const activeUploadCount = Object.keys(uploadProgressMap).length;

  const resetForm = () => {
    setEditingId(null);
    setSection('basic');
    setName('');
    setSelectedCategoryIds(categories[0] ? [categories[0].id] : []);
    setPlatformTags([]);
    setRootTags([]);
    setVerified(true);
    setLogoUrl('');
    setImageUrl('');
    setDescription('');
    setStatus('available');
    setStatusMessage('');
    setFeatured(false);
    setSetupOptions([]);
    setDetails(emptyDetails());
    setScreenshotUrlInput('');
    setNewLinkLabel('');
    setNewLinkUrl('');
    setShowForm(false);
  };

  const openNew = () => {
    resetForm();
    setSelectedCategoryIds(categories[0] ? [categories[0].id] : []);
    setShowForm(true);
  };

  const openEdit = (p: Panel, initialSection: EditorSection = 'basic') => {
    setEditingId(p.id);
    setSection(initialSection);
    setName(p.name);
    const initialCats =
      p.categoryIds && p.categoryIds.length > 0
        ? p.categoryIds
        : p.categoryId
          ? [p.categoryId]
          : [];
    setSelectedCategoryIds(initialCats);
    setPlatformTags(p.platformTags || []);
    setRootTags(p.rootTags || []);
    setVerified(p.verified !== false);
    setLogoUrl(p.logoUrl || '');
    setImageUrl(p.imageUrl || '');
    setDescription(p.description || '');
    setStatus(p.status);
    setStatusMessage(p.statusMessage || '');
    setFeatured(p.featured);
    setSetupOptions((p.setupOptions || []).map((o) => ({ ...o })));
    setDetails({
      usage: p.productDetails?.usage || '',
      features: p.productDetails?.features || '',
      howToUse: p.productDetails?.howToUse || '',
      supportedDevices: p.productDetails?.supportedDevices || '',
      androidVersion: p.productDetails?.androidVersion || '',
      iosCompatibility: p.productDetails?.iosCompatibility || '',
      importantInstructions: p.productDetails?.importantInstructions || '',
      videoUrl: p.productDetails?.videoUrl || '',
      screenshots: [...(p.productDetails?.screenshots || [])],
      extraLinks: [...(p.productDetails?.extraLinks || [])],
    });
    setScreenshotUrlInput('');
    setNewLinkLabel('');
    setNewLinkUrl('');
    setShowForm(true);
  };

  const toggleCategory = (catId: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId],
    );
  };

  const togglePlatform = (tag: PlatformTag) => {
    setPlatformTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const toggleRoot = (tag: RootTag) => {
    setRootTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'logo' | 'cover' | 'screenshot',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl =
        target === 'logo'
          ? await compressImageFile(file, 360, 360, 0.8)
          : target === 'screenshot'
            ? await compressImageFile(file, 720, 480, 0.65)
            : await compressImageFile(file, 800, 800, 0.72);
      if (target === 'logo') setLogoUrl(dataUrl);
      else if (target === 'cover') setImageUrl(dataUrl);
      else {
        setDetails((prev) => ({
          ...prev,
          screenshots: [...(prev.screenshots || []).slice(0, 5), dataUrl],
        }));
      }
      onToast('success', `${target === 'screenshot' ? 'Screenshot' : target === 'logo' ? 'Logo' : 'Cover image'} ready to save.`);
    } catch (err) {
      onToast('error', extractFriendlyError(err));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addSetupOption = (preset: (typeof QUICK_OPTION_PRESETS)[number]) => {
    const next: SetupOption = {
      id: safeId('opt'),
      type: preset.type,
      title: preset.title,
      icon: preset.icon,
      color: preset.color,
      url: '',
      fileName: '',
      fileData: '',
      guideText: '',
      enabled: true,
    };
    setSetupOptions((prev) => [...prev, next]);
  };

  const updateSetupOption = (id: string, patch: Partial<SetupOption>) => {
    setSetupOptions((prev) => prev.map((opt) => (opt.id === id ? { ...opt, ...patch } : opt)));
  };

  const removeSetupOption = (id: string) => {
    setSetupOptions((prev) => prev.filter((opt) => opt.id !== id));
  };

  const moveSetupOption = (index: number, direction: -1 | 1) => {
    setSetupOptions((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const cancelSetupUpload = (optionId: string) => {
    const task = uploadTasksRef.current[optionId];
    if (task) {
      task.cancel();
      delete uploadTasksRef.current[optionId];
    }
    setUploadProgressMap((prev) => {
      const next = { ...prev };
      delete next[optionId];
      return next;
    });
  };

  const handleSetupFileUpload = async (e: ChangeEvent<HTMLInputElement>, optionId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (file.size > MAX_SETUP_FILE_BYTES) {
      onToast(
        'error',
        `File is ${formatFileSize(file.size)}. Maximum supported upload size is 3 GB.`,
      );
      return;
    }

    // Cancel any previous upload on this option
    if (uploadTasksRef.current[optionId]) {
      uploadTasksRef.current[optionId].cancel();
      delete uploadTasksRef.current[optionId];
    }

    setUploadProgressMap((prev) => ({
      ...prev,
      [optionId]: {
        fileName: file.name,
        percent: 0,
        bytesTransferred: 0,
        totalBytes: file.size,
      },
    }));

    const { task, promise } = startSetupFileUpload({
      file,
      panelId: editingId,
      onProgress: (info) => {
        setUploadProgressMap((prev) => ({
          ...prev,
          [optionId]: {
            fileName: file.name,
            ...info,
          },
        }));
      },
    });

    uploadTasksRef.current[optionId] = task;

    try {
      const uploaded = await promise;
      updateSetupOption(optionId, {
        url: uploaded.downloadUrl,
        fileName: uploaded.fileName,
        fileSizeBytes: uploaded.fileSizeBytes,
        storagePath: uploaded.storagePath,
        fileData: '',
      });
      onToast(
        'success',
        `Uploaded "${uploaded.fileName}" (${formatFileSize(uploaded.fileSizeBytes)}) — click Save Changes!`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg !== 'Upload cancelled.') {
        onToast('error', msg);
      } else {
        onToast('info', 'Upload cancelled.');
      }
    } finally {
      delete uploadTasksRef.current[optionId];
      setUploadProgressMap((prev) => {
        const next = { ...prev };
        delete next[optionId];
        return next;
      });
    }
  };

  const addScreenshotUrl = () => {
    const clean = screenshotUrlInput.trim();
    if (!clean) return;
    setDetails((prev) => ({
      ...prev,
      screenshots: [...(prev.screenshots || []).slice(0, 5), clean],
    }));
    setScreenshotUrlInput('');
  };

  const removeScreenshot = (idx: number) => {
    setDetails((prev) => ({
      ...prev,
      screenshots: (prev.screenshots || []).filter((_, i) => i !== idx),
    }));
  };

  const addExtraLink = () => {
    if (!newLinkLabel.trim() || !newLinkUrl.trim()) {
      onToast('error', 'Enter both Link Label and URL.');
      return;
    }
    const item: ProductExtraLink = {
      label: newLinkLabel.trim(),
      url: newLinkUrl.trim(),
    };
    setDetails((prev) => ({
      ...prev,
      extraLinks: [...(prev.extraLinks || []).slice(0, 11), item],
    }));
    setNewLinkLabel('');
    setNewLinkUrl('');
  };

  const removeExtraLink = (idx: number) => {
    setDetails((prev) => ({
      ...prev,
      extraLinks: (prev.extraLinks || []).filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      onToast('error', 'Enter a product name.');
      setSection('basic');
      return;
    }

    const pickedCats = selectedCategoryIds
      .map((cid) => categories.find((c) => c.id === cid))
      .filter((c): c is Category => Boolean(c));
    const primaryCat = pickedCats[0] || categories[0];

    if (!primaryCat) {
      onToast('error', 'Please create at least one Category first.');
      return;
    }

    const finalCatIds = pickedCats.length > 0 ? pickedCats.map((c) => c.id) : [primaryCat.id];

    setSaving(true);
    try {
      await savePanel(editingId, {
        name,
        categoryId: primaryCat.id,
        categoryName: primaryCat.name,
        categoryIds: finalCatIds,
        platformTags,
        rootTags,
        verified,
        logoUrl,
        imageUrl,
        description,
        setupOptions,
        productDetails: details,
        status,
        statusMessage,
        featured,
      });
      onToast('success', editingId ? 'Product updated live!' : 'New product created live!');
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
        categoryIds: p.categoryIds,
        platformTags: p.platformTags,
        rootTags: p.rootTags,
        verified: p.verified,
        logoUrl: p.logoUrl,
        imageUrl: p.imageUrl,
        description: p.description,
        setupOptions: p.setupOptions,
        productDetails: p.productDetails,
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
            Product &amp; Setup Management
          </h2>
          <p className="text-xs text-slate-500">
            Manage products, multi-categories, compatibility, verified badge, File &amp; Setup buttons,
            and rich details — updates live on the storefront.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="min-h-[44px] px-5 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-[#E50914]/40 shadow-md p-4 sm:p-6 space-y-5"
        >
          {/* Form Header */}
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-lg font-bold uppercase text-[#0F172A]">
              {editingId ? `Edit: ${name || 'Product'}` : 'Create New Product'}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              aria-label="Close editor"
              className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 hover:text-[#0F172A] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Section Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100">
            <button
              type="button"
              onClick={() => setSection('basic')}
              className={`min-h-[40px] px-2 rounded-xl text-xs font-bold cursor-pointer ${
                section === 'basic' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
              }`}
            >
              1. Basic &amp; Tags
            </button>
            <button
              type="button"
              onClick={() => setSection('setup')}
              className={`min-h-[40px] px-2 rounded-xl text-xs font-bold cursor-pointer ${
                section === 'setup' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
              }`}
            >
              2. File &amp; Setup ({setupOptions.length})
            </button>
            <button
              type="button"
              onClick={() => setSection('details')}
              className={`min-h-[40px] px-2 rounded-xl text-xs font-bold cursor-pointer ${
                section === 'details' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
              }`}
            >
              3. Details &amp; Media
            </button>
          </div>

          {/* SECTION 1: BASIC INFO, MULTI-CATEGORY & COMPATIBILITY */}
          {section === 'basic' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Product Name</span>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Mishkat VIP Panel"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm text-[#0F172A] focus:outline-none"
                  />
                </label>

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
              </div>

              {/* Separate Compatibility System (Multi-Select) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                  <div className="text-xs font-bold text-[#0F172A] uppercase flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-[#E50914]" />
                    Supported Platforms (Multi-Select)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(['android', 'iphone'] as PlatformTag[]).map((tag) => {
                      const active = platformTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => togglePlatform(tag)}
                          className={`min-h-[38px] px-4 rounded-full text-xs font-bold border cursor-pointer ${
                            active
                              ? 'bg-[#0F172A] text-white border-[#0F172A]'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          {active ? '✓ ' : ''}
                          {tag === 'android' ? 'Android' : 'iPhone / iOS'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                  <div className="text-xs font-bold text-[#0F172A] uppercase flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-[#E50914]" />
                    Root Compatibility (Multi-Select)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(['root', 'non-root'] as RootTag[]).map((tag) => {
                      const active = rootTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleRoot(tag)}
                          className={`min-h-[38px] px-4 rounded-full text-xs font-bold border cursor-pointer ${
                            active
                              ? 'bg-[#E50914] text-white border-[#E50914]'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          {active ? '✓ ' : ''}
                          {tag === 'root' ? 'Root' : 'Non-Root'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Multi-Select Categories */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                <div className="text-xs font-bold text-[#0F172A] uppercase">
                  Categories (Select One or Multiple)
                </div>
                {categories.length === 0 ? (
                  <p className="text-xs text-rose-600">
                    No categories yet. Go to Categories &amp; Prices tab to create categories first.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {categories.map((c) => {
                      const active = selectedCategoryIds.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleCategory(c.id)}
                          className={`min-h-[36px] px-3.5 rounded-full text-xs font-bold border cursor-pointer ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          {active ? '✓ ' : ''}
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Short Description</span>
                <textarea
                  required
                  rows={3}
                  maxLength={4000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Overview shown on the purchase page and product details..."
                  className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm text-[#0F172A] focus:outline-none resize-y"
                />
              </label>

              {/* Images */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">
                    Product Logo (Upload or URL)
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      placeholder="https://... or upload"
                      className="flex-1 min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A]"
                    />
                    <label className="min-h-[42px] px-3 rounded-xl bg-[#0F172A] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0">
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
                  <span className="text-xs font-semibold text-slate-700">
                    Product Card Image (Square, Upload or URL)
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://... or upload"
                      className="flex-1 min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A]"
                    />
                    <label className="min-h-[42px] px-3 rounded-xl bg-[#0F172A] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0">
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
                      className="w-20 h-20 rounded-lg object-cover border border-slate-200 mt-1"
                    />
                  )}
                </div>
              </div>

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
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-[#0F172A]"
                />
              </label>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verified}
                    onChange={(e) => setVerified(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <BadgeCheck className="w-4 h-4 text-emerald-600" />
                  Show Verified Badge
                </label>

                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#E50914]"
                  />
                  Mark as Featured
                </label>
              </div>
            </div>
          )}

          {/* SECTION 2: FILE & SETUP OPTIONS MANAGER */}
          {section === 'setup' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                <div className="text-xs font-bold text-[#0F172A] uppercase">
                  Quick Add Option to Popup
                </div>
                <div className="flex flex-wrap gap-2">
                  {QUICK_OPTION_PRESETS.map((preset) => (
                    <button
                      key={preset.type}
                      type="button"
                      onClick={() => addSetupOption(preset)}
                      className="min-h-[36px] px-3 rounded-xl bg-white border border-slate-300 hover:border-[#E50914] text-xs font-bold text-[#0F172A] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#E50914]" />
                      {preset.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500">
                  Direct upload supports APK, XAPK, ZIP, OBB &amp; any file up to <strong>3 GB</strong>{' '}
                  via Firebase Cloud Storage (requires Storage enabled on <code>mishkat-panel</code>{' '}
                  with Blaze plan &amp; <code>storage.rules</code>). You can also paste a Google Drive,
                  MediaFire, or Telegram download link directly.
                </p>
              </div>

              {setupOptions.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                  No File &amp; Setup options added yet. Use the Quick Add buttons above.
                </div>
              ) : (
                <div className="space-y-3">
                  {setupOptions.map((opt, idx) => (
                    <div
                      key={opt.id}
                      className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#0F172A] uppercase">
                            #{idx + 1} · {opt.type}
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={opt.enabled !== false}
                              onChange={(e) =>
                                updateSetupOption(opt.id, { enabled: e.target.checked })
                              }
                              className="accent-emerald-600"
                            />
                            Enabled
                          </label>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveSetupOption(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move up"
                            className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSetupOption(idx, 1)}
                            disabled={idx === setupOptions.length - 1}
                            aria-label="Move down"
                            className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeSetupOption(opt.id)}
                            aria-label="Delete option"
                            className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          value={opt.title}
                          onChange={(e) => updateSetupOption(opt.id, { title: e.target.value })}
                          placeholder="Custom Button Title"
                          className="min-h-[40px] px-3 rounded-xl bg-slate-50 border border-slate-300 text-xs font-semibold text-[#0F172A]"
                        />
                        <select
                          value={opt.icon}
                          onChange={(e) => updateSetupOption(opt.id, { icon: e.target.value })}
                          className="min-h-[40px] px-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A]"
                        >
                          {ICON_OPTIONS.map((ic) => (
                            <option key={ic.value} value={ic.value}>
                              Icon: {ic.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={opt.color}
                          onChange={(e) =>
                            updateSetupOption(opt.id, {
                              color: e.target.value as SetupOptionColor,
                            })
                          }
                          className="min-h-[40px] px-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A]"
                        >
                          {COLOR_OPTIONS.map((cl) => (
                            <option key={cl.value} value={cl.value}>
                              Color: {cl.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {opt.type !== 'details' && (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type="url"
                              value={opt.url || ''}
                              onChange={(e) => updateSetupOption(opt.id, { url: e.target.value })}
                              placeholder={
                                opt.type === 'video'
                                  ? 'https://youtube.com/watch?v=...'
                                  : opt.type === 'telegram'
                                    ? 'https://t.me/...'
                                    : 'https://... (Direct download or website link)'
                              }
                              className="min-h-[40px] px-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A]"
                            />
                            {(opt.type === 'apk' || opt.type === 'custom') && (
                              <div className="flex flex-wrap items-center gap-2">
                                <label
                                  className={`min-h-[40px] px-3.5 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 ${
                                    uploadProgressMap[opt.id]
                                      ? 'bg-slate-400 cursor-not-allowed'
                                      : 'bg-[#0F172A] hover:bg-slate-800 cursor-pointer'
                                  }`}
                                >
                                  {uploadProgressMap[opt.id] ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Upload className="w-3.5 h-3.5" />
                                  )}
                                  {uploadProgressMap[opt.id]
                                    ? `Uploading ${uploadProgressMap[opt.id].percent}%`
                                    : 'Upload File (up to 3 GB)'}
                                  <input
                                    type="file"
                                    disabled={Boolean(uploadProgressMap[opt.id])}
                                    className="hidden"
                                    onChange={(e) => handleSetupFileUpload(e, opt.id)}
                                  />
                                </label>
                                {opt.fileName && !uploadProgressMap[opt.id] && (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-700 font-semibold max-w-full">
                                    <span className="truncate max-w-[160px]">{opt.fileName}</span>
                                    {opt.fileSizeBytes ? (
                                      <span className="text-emerald-600/90 font-mono shrink-0">
                                        ({formatFileSize(opt.fileSizeBytes)})
                                      </span>
                                    ) : null}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSetupOption(opt.id, {
                                          fileName: '',
                                          fileSizeBytes: undefined,
                                          storagePath: undefined,
                                          fileData: '',
                                        })
                                      }
                                      aria-label="Clear file attachment info"
                                      className="text-emerald-700 hover:text-rose-600 cursor-pointer shrink-0"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {uploadProgressMap[opt.id] && (
                            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-bold text-[#0F172A] truncate">
                                  {uploadProgressMap[opt.id].fileName}
                                </span>
                                <span className="font-mono font-bold text-[#E50914] shrink-0 tabular-nums">
                                  {uploadProgressMap[opt.id].percent}% ·{' '}
                                  {formatFileSize(uploadProgressMap[opt.id].bytesTransferred)} /{' '}
                                  {formatFileSize(uploadProgressMap[opt.id].totalBytes)}
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#E50914] to-[#FF3B44] transition-all duration-150"
                                  style={{ width: `${uploadProgressMap[opt.id].percent}%` }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-[11px] text-slate-500">
                                <span>Keep this page open while uploading large APKs...</span>
                                <button
                                  type="button"
                                  onClick={() => cancelSetupUpload(opt.id)}
                                  className="font-bold text-rose-600 hover:underline cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {(opt.type === 'guide' || opt.type === 'custom') && (
                        <textarea
                          rows={3}
                          value={opt.guideText || ''}
                          onChange={(e) => updateSetupOption(opt.id, { guideText: e.target.value })}
                          placeholder="Write step-by-step setup instructions shown when expanded..."
                          className="w-full p-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A]"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION 3: RICH PRODUCT DETAILS & SCREENSHOTS */}
          {section === 'details' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">What It Is Used For</span>
                  <textarea
                    rows={2}
                    value={details.usage || ''}
                    onChange={(e) => setDetails((d) => ({ ...d, usage: e.target.value }))}
                    placeholder="Product কী কাজে ব্যবহার হয়..."
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">Features</span>
                  <textarea
                    rows={2}
                    value={details.features || ''}
                    onChange={(e) => setDetails((d) => ({ ...d, features: e.target.value }))}
                    placeholder="• Safe Anti-Ban\n• Instant Key..."
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A]"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  How To Use / ব্যবহার করার নিয়ম
                </span>
                <textarea
                  rows={3}
                  value={details.howToUse || ''}
                  onChange={(e) => setDetails((d) => ({ ...d, howToUse: e.target.value }))}
                  placeholder="Step 1: ...\nStep 2: ..."
                  className="w-full p-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">Supported Devices</span>
                  <input
                    type="text"
                    value={details.supportedDevices || ''}
                    onChange={(e) =>
                      setDetails((d) => ({ ...d, supportedDevices: e.target.value }))
                    }
                    placeholder="e.g. All Android / iPhone 11+"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">Android Version</span>
                  <input
                    type="text"
                    value={details.androidVersion || ''}
                    onChange={(e) => setDetails((d) => ({ ...d, androidVersion: e.target.value }))}
                    placeholder="e.g. Android 10 – 15"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">iPhone Compatibility</span>
                  <input
                    type="text"
                    value={details.iosCompatibility || ''}
                    onChange={(e) =>
                      setDetails((d) => ({ ...d, iosCompatibility: e.target.value }))
                    }
                    placeholder="e.g. iOS 15 – 18"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">Important Instructions</span>
                  <textarea
                    rows={2}
                    value={details.importantInstructions || ''}
                    onChange={(e) =>
                      setDetails((d) => ({ ...d, importantInstructions: e.target.value }))
                    }
                    placeholder="Warnings, required settings, backup notes..."
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    Video Tutorial URL (YouTube)
                  </span>
                  <input
                    type="url"
                    value={details.videoUrl || ''}
                    onChange={(e) => setDetails((d) => ({ ...d, videoUrl: e.target.value }))}
                    placeholder="https://youtube.com/watch?v=..."
                    className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-300 text-xs text-[#0F172A]"
                  />
                </label>
              </div>

              {/* Screenshots */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                <div className="text-xs font-bold text-[#0F172A] uppercase">
                  Product Screenshots / Additional Images (Max 6)
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="url"
                    value={screenshotUrlInput}
                    onChange={(e) => setScreenshotUrlInput(e.target.value)}
                    placeholder="Paste image URL..."
                    className="flex-1 min-w-[180px] min-h-[40px] px-3 rounded-xl bg-white border border-slate-300 text-xs text-[#0F172A]"
                  />
                  <button
                    type="button"
                    onClick={addScreenshotUrl}
                    className="min-h-[40px] px-3.5 rounded-xl bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    Add URL
                  </button>
                  <label className="min-h-[40px] px-3.5 rounded-xl bg-[#0F172A] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e, 'screenshot')}
                    />
                  </label>
                </div>
                {details.screenshots && details.screenshots.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
                    {details.screenshots.map((src, idx) => (
                      <div key={`${idx}`} className="relative rounded-lg overflow-hidden border border-slate-200 aspect-video bg-white">
                        <ImageWithFallback src={src} alt={`Screenshot ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeScreenshot(idx)}
                          aria-label="Remove screenshot"
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Additional Links */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                <div className="text-xs font-bold text-[#0F172A] uppercase">Additional Links</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newLinkLabel}
                    onChange={(e) => setNewLinkLabel(e.target.value)}
                    placeholder="Link label (e.g. Drivers)"
                    className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-300 text-xs text-[#0F172A]"
                  />
                  <input
                    type="url"
                    value={newLinkUrl}
                    onChange={(e) => setNewLinkUrl(e.target.value)}
                    placeholder="https://..."
                    className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-300 text-xs text-[#0F172A]"
                  />
                  <button
                    type="button"
                    onClick={addExtraLink}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[#0F172A] text-white text-xs font-bold cursor-pointer"
                  >
                    + Add Link
                  </button>
                </div>
                {details.extraLinks && details.extraLinks.length > 0 && (
                  <div className="space-y-1.5">
                    {details.extraLinks.map((lnk, idx) => (
                      <div key={`${idx}`} className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs">
                        <span className="truncate font-semibold text-[#0F172A]">
                          {lnk.label} — <span className="font-normal text-slate-500">{lnk.url}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => removeExtraLink(idx)}
                          className="text-rose-600 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Save Footer */}
          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-200">
            <button
              type="submit"
              disabled={saving || uploading || activeUploadCount > 0}
              className="min-h-[46px] px-6 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 shadow-sm"
            >
              {(saving || uploading || activeUploadCount > 0) && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              {activeUploadCount > 0
                ? 'Uploading file...'
                : editingId
                  ? 'Save Changes'
                  : 'Create Product'}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[46px] px-5 rounded-full bg-slate-100 text-slate-700 text-sm font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {panels.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-700">No products created yet.</p>
          <p className="text-xs text-slate-500">
            Click &ldquo;Add Product&rdquo; above to create your first digital panel.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {panels.map((p) => {
            const catNames = (p.categoryIds && p.categoryIds.length > 0 ? p.categoryIds : [p.categoryId])
              .map((cid) => categories.find((c) => c.id === cid)?.name)
              .filter(Boolean);
            const displayCats = catNames.length > 0 ? catNames.join(', ') : p.categoryName;
            const setupCount = (p.setupOptions || []).filter((o) => o.enabled !== false).length;

            return (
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
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-base font-bold text-[#0F172A] font-sans truncate">
                        {p.name}
                      </h3>
                      {p.verified !== false && (
                        <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      {p.featured && (
                        <span className="text-xs font-bold text-[#E50914]">· Featured</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">{displayCats}</span>
                      {p.platformTags && p.platformTags.length > 0 && (
                        <span>· {p.platformTags.map((t) => (t === 'android' ? 'Android' : 'iPhone')).join('/')}</span>
                      )}
                      {p.rootTags && p.rootTags.length > 0 && (
                        <span>· {p.rootTags.map((t) => (t === 'root' ? 'Root' : 'Non-Root')).join('/')}</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                        From {formatBDT(p.minPrice)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-600 font-semibold tabular-nums">
                        {p.totalAvailableStock} available
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#7C3AED] font-semibold">
                        {setupCount} setup {setupCount === 1 ? 'option' : 'options'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    aria-label={`Status for ${p.name}`}
                    value={p.status}
                    onChange={(e) => handleQuickStatus(p, e.target.value as PanelStatus)}
                    className="min-h-[38px] px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-xs font-semibold text-[#0F172A]"
                  >
                    <option value="available">Available</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="updating">Updating</option>
                    <option value="unavailable">Unavailable</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => openEdit(p, 'setup')}
                    className="min-h-[38px] px-3 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-xs font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FolderDown className="w-3.5 h-3.5" />
                    Setup
                  </button>
                  <button
                    type="button"
                    onClick={() => onManagePricing(p.id)}
                    className="min-h-[38px] px-3 rounded-lg bg-[#0F172A] text-xs font-bold text-white cursor-pointer"
                  >
                    Prices
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(p, 'basic')}
                    aria-label={`Edit ${p.name}`}
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-slate-100 border border-slate-200 text-[#0F172A] cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    aria-label={`Delete ${p.name}`}
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-rose-50 border border-rose-200 text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
