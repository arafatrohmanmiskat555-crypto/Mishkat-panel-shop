import { Timestamp } from 'firebase/firestore';

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `৳${safe.toLocaleString('en-BD', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (value instanceof Timestamp) return value.toDate();
  if (typeof value === 'object' && value !== null && 'seconds' in value) {
    const secs = Number((value as { seconds: unknown }).seconds);
    if (Number.isFinite(secs)) return new Date(secs * 1000);
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

export function formatDateTime(value: unknown): string {
  const date = toDate(value);
  if (!date) return '—';
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatShortDate(value: unknown): string {
  const date = toDate(value);
  if (!date) return '—';
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRemaining(expiresAt: unknown): { text: string; expired: boolean } {
  const date = toDate(expiresAt);
  if (!date) return { text: '—', expired: false };
  const diffMs = date.getTime() - Date.now();
  if (diffMs <= 0) {
    return { text: 'Expired', expired: true };
  }
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return { text: `${days}d ${hours}h left`, expired: false };
  if (hours > 0) return { text: `${hours}h ${minutes}m left`, expired: false };
  return { text: `${Math.max(1, minutes)}m left`, expired: false };
}

export function formatCountdown(expiresAt: unknown, nowMs: number): { text: string; expired: boolean } {
  const date = toDate(expiresAt);
  if (!date) return { text: '—', expired: false };
  const diffMs = date.getTime() - nowMs;
  if (diffMs <= 0) {
    return { text: 'Expired', expired: true };
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');

  if (days > 0) return { text: `${days}d ${pad(hours)}h ${pad(minutes)}m`, expired: false };
  if (hours > 0) return { text: `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`, expired: false };
  return { text: `${pad(minutes)}m ${pad(seconds)}s`, expired: false };
}

export function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60);
  return cleaned || `item-${Date.now().toString(36)}`;
}

export function safeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function generateOrderCode(): string {
  const year = new Date().getFullYear();
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `MPS-${year}-${rand}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Resizes and compresses an uploaded image file to a compact JPEG data URL
 * so it fits comfortably within Firestore document budgets (<= 110 KB).
 */
export function compressImageFile(
  file: File,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.78,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the selected image.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.fillStyle = '#070709';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let result = canvas.toDataURL('image/jpeg', quality);
        // Step down quality if still large for Firestore limits
        let q = quality;
        while (result.length > 135000 && q > 0.35) {
          q -= 0.1;
          result = canvas.toDataURL('image/jpeg', q);
        }
        if (result.length > 145000) {
          reject(new Error('Image is too complex/large. Please use a smaller image or an HTTPS image URL.'));
          return;
        }
        resolve(result);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function extractFriendlyError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('Quota exceeded')) {
    return 'Daily Firestore quota exceeded. Quota resets at midnight Pacific.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in Firebase Console. Please use Google Sign-In or enable Email/Password under Firebase Auth Providers.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
    return 'Invalid email or password. Please try again.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters long.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Sign-in popup was closed before completing.';
  }
  try {
    const parsed = JSON.parse(raw) as { error?: string; path?: string };
    if (parsed.error && parsed.error.includes('Missing or insufficient permissions')) {
      return `Permission denied while accessing ${parsed.path || 'data'}. Make sure your email is verified and you have access.`;
    }
    if (parsed.error) return parsed.error;
  } catch {
    // Plain error message
  }
  return raw.replace(/^Firebase:\s*/i, '').trim() || 'Something went wrong. Please try again.';
}
