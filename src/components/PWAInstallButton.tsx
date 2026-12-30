import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface Props {
  variant?: 'card' | 'compact' | 'fullWidthDark';
}

export function PWAInstallButton({ variant = 'card' }: Props) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const getBtnClass = (installable: boolean) => {
    if (variant === 'fullWidthDark') {
      return 'w-full min-h-[48px] px-6 rounded-2xl bg-[#0A0A0C] hover:bg-[#1C1C22] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-md transition-colors';
    }
    if (variant === 'compact') {
      return installable
        ? 'h-9 px-3 rounded-full bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm whitespace-nowrap shrink-0'
        : 'hidden sm:inline-flex h-9 px-3 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[#0F172A] text-xs font-bold items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0';
    }
    return installable
      ? 'min-h-[44px] px-5 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-colors'
      : 'min-h-[44px] px-5 rounded-full bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-colors';
  };

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={getBtnClass(true)}>
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={getBtnClass(false)}
      >
        <Smartphone className="w-4 h-4 shrink-0" />
        <span>{isIOS ? 'Install on iOS' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3 id="install-guide-title" className="text-lg font-bold text-[#0F172A]">
                {isIOS ? 'Install on iPhone / iPad' : 'Install MISHKAT PANEL SHOP'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-sm text-slate-600 list-decimal list-inside">
                <li>
                  Tap the <strong>Share</strong> button in Safari toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong>Add</strong> to launch it like a native app.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2 text-sm text-slate-600 list-decimal list-inside">
                <li>
                  Open the browser menu (<strong>⋮</strong>) in Chrome / Edge.
                </li>
                <li>
                  Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </li>
                <li>Confirm to install MISHKAT PANEL SHOP on your phone.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[42px] rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
