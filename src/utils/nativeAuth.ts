import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import {
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  type Auth,
  type User,
} from 'firebase/auth';

/**
 * Web OAuth Client ID used by Android Credential Manager / Google Sign-In
 * via R.string.default_web_client_id (injected during APK build when not
 * already provided by google-services.json).
 * Note: @capacitor-firebase/authentication v7 does not expose a JS initialize()
 * method; it reads default_web_client_id from Android resources natively.
 */
export const GOOGLE_WEB_CLIENT_ID =
  '775477402088-4h151dqestmu2tm4n8fpvkqrve6vne69.apps.googleusercontent.com';

function formatNativeError(err: unknown): string {
  if (err instanceof Error) {
    const withCode = err as Error & { code?: unknown };
    const code =
      typeof withCode.code === 'string' || typeof withCode.code === 'number'
        ? `[${String(withCode.code)}] `
        : '';
    return `${code}${err.message || err.name}`;
  }
  if (err && typeof err === 'object') {
    const obj = err as { code?: unknown; message?: unknown; errorMessage?: unknown };
    const code =
      typeof obj.code === 'string' || typeof obj.code === 'number'
        ? `[${String(obj.code)}] `
        : '';
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return `${code}${obj.message.trim()}`;
    }
    if (typeof obj.errorMessage === 'string' && obj.errorMessage.trim()) {
      return `${code}${obj.errorMessage.trim()}`;
    }
    try {
      return `${code}${JSON.stringify(err)}`;
    } catch {
      return `${code}${String(err)}`;
    }
  }
  return String(err);
}

export function isNativeAndroidApp(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function configureNativeChrome(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  document.documentElement.classList.add('capacitor-native');
  if (!Capacitor.isPluginAvailable('StatusBar')) return;

  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({ color: '#FFFFFF' });
    // Style.Light = dark icons on light (#FFFFFF) background in Capacitor StatusBar
    await StatusBar.setStyle({ style: Style.Light });
  } catch {
    // Ignore on unsupported devices
  }
}

export async function signInWithGoogleNativeOrWeb(
  auth: Auth,
  googleProvider: GoogleAuthProvider,
): Promise<User> {
  if (Capacitor.isNativePlatform()) {
    const platform = Capacitor.getPlatform();
    if (!Capacitor.isPluginAvailable('FirebaseAuthentication')) {
      throw new Error(
        `FirebaseAuthentication plugin is not registered in the native bridge (platform: ${platform}). Ensure @capacitor-firebase/authentication is in package.json and synced with npx cap sync android.`,
      );
    }

    let idToken: string | undefined;
    try {
      const result = await FirebaseAuthentication.signInWithGoogle({
        useCredentialManager: true,
      });
      idToken = result?.credential?.idToken;
      if (!idToken) {
        const resultKeys = result ? Object.keys(result).join(', ') : 'none';
        const credKeys = result?.credential ? Object.keys(result.credential).join(', ') : 'none';
        throw new Error(
          `Native Google Sign-In returned no idToken (result keys: [${resultKeys}], credential keys: [${credKeys}]). Check google-services.json, default_web_client_id (${GOOGLE_WEB_CLIENT_ID}), and SHA-1/SHA-256 fingerprint.`,
        );
      }
    } catch (err) {
      const realError = formatNativeError(err);
      throw new Error(realError);
    }

    try {
      const credential = GoogleAuthProvider.credential(idToken);
      const userCred = await signInWithCredential(auth, credential);
      return userCred.user;
    } catch (err) {
      const realError = formatNativeError(err);
      throw new Error(`Firebase signInWithCredential failed: ${realError}`);
    }
  }

  // Standard Web / PWA flow
  const userCred = await signInWithPopup(auth, googleProvider);
  return userCred.user;
}

export async function signOutNativeSafe(): Promise<void> {
  if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('FirebaseAuthentication')) {
    try {
      await FirebaseAuthentication.signOut();
    } catch {
      // Ignore native sign-out errors
    }
  }
}
