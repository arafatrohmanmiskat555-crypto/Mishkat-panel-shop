export const APP_VERSION = '2.5.0';

export interface RemoteVersionInfo {
  version: string;
  updatedAt?: string;
  title?: string;
  notes?: string;
  forceReload?: boolean;
}

/** Compares semantic version strings like "2.2.0" vs "2.1.5". */
export function isNewerVersion(remote: string, current: string): boolean {
  const parse = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('.')
      .map((n) => parseInt(n, 10) || 0);
  const r = parse(remote);
  const c = parse(current);
  const len = Math.max(r.length, c.length);
  for (let i = 0; i < len; i++) {
    const rv = r[i] ?? 0;
    const cv = c[i] ?? 0;
    if (rv > cv) return true;
    if (rv < cv) return false;
  }
  return false;
}

/**
 * Fetches /version.json directly from the server (bypassing caches).
 * Returns the RemoteVersionInfo when a newer version is available, else null.
 */
export async function checkForAppUpdate(): Promise<RemoteVersionInfo | null> {
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as RemoteVersionInfo;
    if (!data?.version || typeof data.version !== 'string') return null;
    if (isNewerVersion(data.version, APP_VERSION)) {
      return data;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Safely updates the app UI without losing login, wallet balance, orders, or keys.
 *
 * IMPORTANT: Only deletes Service Worker HTTP caches (window.caches).
 * Never clears IndexedDB, localStorage, or sessionStorage so Firebase Auth
 * remains signed in and Firestore user data stays 100% untouched.
 */
export async function performSafeAppUpdate(): Promise<void> {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const reg of regs) {
        try {
          await reg.update();
          if (reg.waiting) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
        } catch {
          // Ignore individual SW errors
        }
      }
    }

    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    }
  } catch {
    // Still reload cleanly even if Cache API is unavailable
  }

  // Reload with cache-busting query stripped via replace/reload
  const url = new URL(window.location.href);
  url.searchParams.set('v', String(Date.now()));
  window.location.replace(url.toString());
}
