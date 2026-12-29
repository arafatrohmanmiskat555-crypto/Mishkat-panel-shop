import { Component, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { FIREBASE_CONSOLE_UPGRADE_URL } from '../firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
    isQuotaError: false,
  };

  static getDerivedStateFromError(error: Error): State {
    const raw = error?.message || 'Unexpected error occurred.';
    const isQuotaError = raw.includes('Quota exceeded') || raw.includes('Free daily');
    let friendly = raw;
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed.error) {
        friendly = `${parsed.error}${parsed.path ? ` (${parsed.operationType || 'op'} on ${parsed.path})` : ''}`;
      }
    } catch {
      // keep raw
    }
    return {
      hasError: true,
      message: friendly,
      isQuotaError,
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Unhandled UI Error:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-dvh bg-[#F8F9FB] text-[#0F172A] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-4 shadow-lg">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6 text-[#E50914]" />
          </div>
          <h2 className="text-2xl font-bold tracking-wide uppercase text-[#0F172A]">
            Something Went Wrong
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed break-words">{this.state.message}</p>
          {this.state.isQuotaError && (
            <p className="text-xs text-amber-700">
              Daily free-tier quota resets at midnight Pacific.{' '}
              <a
                href={FIREBASE_CONSOLE_UPGRADE_URL}
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-amber-900"
              >
                Open Firebase Quota Console
              </a>
            </p>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Reload Shop
          </button>
        </div>
      </div>
    );
  }
}
