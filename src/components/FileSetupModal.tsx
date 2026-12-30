import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Download,
  ExternalLink,
  FileArchive,
  Globe,
  Info,
  Link2,
  Play,
  Send,
  Shield,
  Smartphone,
  Wrench,
  X,
} from 'lucide-react';
import { type Panel, type SetupOption, type SetupOptionColor } from '../types';
import { formatFileSize } from '../utils/storageUpload';
import { ImageWithFallback } from './ImageWithFallback';

interface Props {
  panel: Panel | null;
  onClose: () => void;
  onBuyNow: (panel: Panel) => void;
}

const COLOR_CLASS_MAP: Record<SetupOptionColor, string> = {
  red: 'bg-[#E50914] hover:bg-[#C40812] text-white',
  purple: 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white',
  blue: 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white',
  sky: 'bg-[#0284C7] hover:bg-[#0369A1] text-white',
  emerald: 'bg-[#059669] hover:bg-[#047857] text-white',
  navy: 'bg-[#0F172A] hover:bg-[#1E293B] text-white',
};

function getOptionIcon(iconKey: string) {
  switch (iconKey) {
    case 'video':
      return Play;
    case 'telegram':
      return Send;
    case 'apk':
      return Download;
    case 'file':
      return FileArchive;
    case 'website':
      return Globe;
    case 'guide':
      return BookOpen;
    case 'details':
      return Info;
    case 'shield':
      return Shield;
    case 'wrench':
      return Wrench;
    default:
      return Link2;
  }
}

function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/,
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

function triggerInlineDownload(fileData: string, fileName?: string) {
  const a = document.createElement('a');
  a.href = fileData;
  a.download = fileName || 'setup-file';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function FileSetupModal({ panel, onClose, onBuyNow }: Props) {
  const [view, setView] = useState<'setup' | 'details'>('setup');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [activeScreenshot, setActiveScreenshot] = useState<string | null>(null);

  const enabledOptions = useMemo(
    () => (panel?.setupOptions || []).filter((o) => o && o.enabled !== false),
    [panel?.setupOptions],
  );

  const hasRichDetails = useMemo(() => {
    if (!panel) return false;
    const d = panel.productDetails;
    return Boolean(
      panel.description?.trim() ||
        d?.usage?.trim() ||
        d?.features?.trim() ||
        d?.howToUse?.trim() ||
        d?.supportedDevices?.trim() ||
        d?.androidVersion?.trim() ||
        d?.iosCompatibility?.trim() ||
        d?.importantInstructions?.trim() ||
        d?.videoUrl?.trim() ||
        (d?.screenshots && d.screenshots.length > 0) ||
        (d?.extraLinks && d.extraLinks.length > 0) ||
        (panel.platformTags && panel.platformTags.length > 0) ||
        (panel.rootTags && panel.rootTags.length > 0),
    );
  }, [panel]);

  if (!panel) return null;

  const details = panel.productDetails || {};
  const detailsVideoEmbed = getYouTubeEmbedUrl(details.videoUrl);

  const handleOptionClick = (opt: SetupOption) => {
    if (opt.type === 'details') {
      setView('details');
      return;
    }

    if (opt.type === 'guide' || (opt.guideText && !opt.url && !opt.fileData)) {
      setExpandedId((prev) => (prev === opt.id ? null : opt.id));
      return;
    }

    if (opt.type === 'video' && getYouTubeEmbedUrl(opt.url)) {
      setExpandedId((prev) => (prev === opt.id ? null : opt.id));
      return;
    }

    if (opt.fileData) {
      triggerInlineDownload(opt.fileData, opt.fileName);
      return;
    }

    if (opt.url && opt.url.trim()) {
      window.open(opt.url.trim(), '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${panel.name} File & Setup`}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white border border-slate-200 rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top White Header: Product Name + Close Button */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <ImageWithFallback
              src={panel.logoUrl || panel.imageUrl}
              alt={panel.name}
              className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold text-[#0F172A] leading-tight truncate font-sans">
                {panel.name}
              </h2>
              <p className="text-xs font-medium text-slate-500 truncate">File &amp; Setup Center</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean Switcher Tabs */}
        {hasRichDetails && (
          <div className="px-5 pt-3 pb-1 shrink-0 bg-white">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100">
              <button
                type="button"
                onClick={() => setView('setup')}
                className={`min-h-[38px] rounded-xl text-xs font-bold cursor-pointer ${
                  view === 'setup'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                File &amp; Setup
              </button>
              <button
                type="button"
                onClick={() => setView('details')}
                className={`min-h-[38px] rounded-xl text-xs font-bold cursor-pointer ${
                  view === 'details'
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Product Details
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-white">
          {view === 'setup' ? (
            <>
              {enabledOptions.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 px-5 py-8 text-center space-y-2">
                  <Wrench className="w-8 h-8 text-slate-400 mx-auto" />
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    No Setup Files Added Yet
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Admin has not added setup videos, APK downloads, or guides for this product yet.
                  </p>
                  {hasRichDetails && (
                    <button
                      type="button"
                      onClick={() => setView('details')}
                      className="mt-2 min-h-[38px] px-4 rounded-full bg-[#0F172A] text-white text-xs font-bold cursor-pointer"
                    >
                      View Product Details
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {enabledOptions.map((opt) => {
                    const Icon = getOptionIcon(opt.icon || opt.type);
                    const colorClass = COLOR_CLASS_MAP[opt.color] || COLOR_CLASS_MAP.blue;
                    const embedUrl = opt.type === 'video' ? getYouTubeEmbedUrl(opt.url) : null;
                    const isExpandable =
                      opt.type === 'guide' ||
                      Boolean(embedUrl) ||
                      (Boolean(opt.guideText) && !opt.url && !opt.fileData);
                    const isExpanded = expandedId === opt.id;

                    return (
                      <div key={opt.id} className="space-y-2">
                        <button
                          type="button"
                          onClick={() => handleOptionClick(opt)}
                          className={`w-full min-h-[54px] px-4 py-3 rounded-2xl shadow-sm flex items-center justify-between gap-3 text-left cursor-pointer ${colorClass}`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                              <Icon className="w-5 h-5" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-bold leading-snug truncate">
                                {opt.title}
                              </span>
                              {opt.fileName && (
                                <span className="block text-[11px] opacity-90 truncate">
                                  {opt.fileName}
                                  {opt.fileSizeBytes ? ` · ${formatFileSize(opt.fileSizeBytes)}` : ''}
                                </span>
                              )}
                            </span>
                          </span>
                          <span className="shrink-0">
                            {isExpandable ? (
                              isExpanded ? (
                                <ChevronUp className="w-5 h-5" />
                              ) : (
                                <ChevronDown className="w-5 h-5" />
                              )
                            ) : opt.fileData ? (
                              <Download className="w-5 h-5" />
                            ) : opt.type === 'details' ? (
                              <Info className="w-5 h-5" />
                            ) : (
                              <ExternalLink className="w-4 h-4" />
                            )}
                          </span>
                        </button>

                        {/* Expanded Video Embed */}
                        {isExpanded && embedUrl && (
                          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-black space-y-2">
                            <div className="aspect-video w-full">
                              <iframe
                                src={embedUrl}
                                title={opt.title}
                                className="w-full h-full border-0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            </div>
                            {opt.url && (
                              <a
                                href={opt.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block text-center text-xs font-semibold text-white bg-[#0F172A] py-2"
                              >
                                Open on YouTube ↗
                              </a>
                            )}
                          </div>
                        )}

                        {/* Expanded Setup Guide Text */}
                        {isExpanded && opt.guideText && (
                          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs sm:text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                            {opt.guideText}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              {/* Compatibility Tags */}
              {((panel.platformTags && panel.platformTags.length > 0) ||
                (panel.rootTags && panel.rootTags.length > 0)) && (
                <div className="flex flex-wrap gap-1.5">
                  {panel.platformTags?.includes('android') && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                      <Smartphone className="w-3.5 h-3.5" />
                      Android
                    </span>
                  )}
                  {panel.platformTags?.includes('iphone') && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-300 text-[#0F172A] text-xs font-bold">
                      <Smartphone className="w-3.5 h-3.5" />
                      iPhone / iOS
                    </span>
                  )}
                  {panel.rootTags?.includes('root') && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-[#E50914] text-xs font-bold">
                      <Cpu className="w-3.5 h-3.5" />
                      Root
                    </span>
                  )}
                  {panel.rootTags?.includes('non-root') && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold">
                      <Shield className="w-3.5 h-3.5" />
                      Non-Root
                    </span>
                  )}
                </div>
              )}

              {/* Description */}
              {panel.description && (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F172A]">
                    Description
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {panel.description}
                  </p>
                </div>
              )}

              {details.usage && (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F172A]">
                    What It Is Used For
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {details.usage}
                  </p>
                </div>
              )}

              {details.features && (
                <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Features
                  </h3>
                  <div className="text-xs sm:text-sm text-emerald-950 whitespace-pre-wrap leading-relaxed">
                    {details.features}
                  </div>
                </div>
              )}

              {details.howToUse && (
                <div className="rounded-2xl bg-blue-50/70 border border-blue-200 p-4 space-y-1">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-blue-800">
                    How To Use / ব্যবহারের নিয়ম
                  </h3>
                  <p className="text-xs sm:text-sm text-blue-950 whitespace-pre-wrap leading-relaxed">
                    {details.howToUse}
                  </p>
                </div>
              )}

              {(details.supportedDevices || details.androidVersion || details.iosCompatibility) && (
                <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2 text-xs">
                  <h3 className="font-bold uppercase tracking-wide text-[#0F172A]">
                    Device Compatibility
                  </h3>
                  {details.supportedDevices && (
                    <div>
                      <span className="font-semibold text-slate-600">Supported Devices: </span>
                      <span className="text-[#0F172A]">{details.supportedDevices}</span>
                    </div>
                  )}
                  {details.androidVersion && (
                    <div>
                      <span className="font-semibold text-slate-600">Android Version: </span>
                      <span className="text-[#0F172A]">{details.androidVersion}</span>
                    </div>
                  )}
                  {details.iosCompatibility && (
                    <div>
                      <span className="font-semibold text-slate-600">iPhone Compatibility: </span>
                      <span className="text-[#0F172A]">{details.iosCompatibility}</span>
                    </div>
                  )}
                </div>
              )}

              {details.importantInstructions && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-1">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-amber-800 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Important Instructions
                  </h3>
                  <p className="text-xs sm:text-sm text-amber-950 whitespace-pre-wrap leading-relaxed">
                    {details.importantInstructions}
                  </p>
                </div>
              )}

              {detailsVideoEmbed && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F172A]">
                    Video Tutorial
                  </h3>
                  <div className="rounded-2xl overflow-hidden border border-slate-200 bg-black aspect-video">
                    <iframe
                      src={detailsVideoEmbed}
                      title={`${panel.name} Video Tutorial`}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}

              {details.screenshots && details.screenshots.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F172A]">
                    Screenshots &amp; Preview
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {details.screenshots.map((src, idx) => (
                      <button
                        key={`${src.slice(0, 24)}-${idx}`}
                        type="button"
                        onClick={() => setActiveScreenshot(src)}
                        className="rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-100 cursor-pointer"
                      >
                        <ImageWithFallback
                          src={src}
                          alt={`${panel.name} screenshot ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {details.extraLinks && details.extraLinks.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F172A]">
                    Additional Links
                  </h3>
                  <div className="space-y-2">
                    {details.extraLinks.map((lnk, idx) => (
                      <a
                        key={`${lnk.url}-${idx}`}
                        href={lnk.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[#0F172A] text-xs font-bold flex items-center justify-between gap-2"
                      >
                        <span className="truncate">{lnk.label || lnk.url}</span>
                        <ExternalLink className="w-4 h-4 shrink-0 text-slate-500" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Sticky CTA */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-xl bg-white border border-slate-300 text-[#0F172A] text-xs font-bold cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onBuyNow(panel);
            }}
            className="flex-1 min-h-[44px] px-5 rounded-xl bg-[#E50914] hover:bg-[#C40812] text-white text-xs font-bold uppercase tracking-wide cursor-pointer shadow-sm"
          >
            Buy Now
          </button>
        </div>
      </div>

      {/* Fullscreen Screenshot Preview */}
      {activeScreenshot && (
        <div
          className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setActiveScreenshot(null);
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveScreenshot(null);
            }}
            aria-label="Close image"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white text-[#0F172A] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={activeScreenshot}
            alt="Product screenshot preview"
            className="max-w-full max-h-[85dvh] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
