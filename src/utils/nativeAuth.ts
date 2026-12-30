import {
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  type Auth,
} from 'firebase/auth';

interface CapacitorFirebaseAuthPlugin {
  signInWithGoogle: (options?: {
    useCredentialManager?: boolean;
  }) => Promise<{ credential?: { idToken?: string; accessToken?: string } }>;
  signOut: () => Promise<void>;
}

interface CapacitorStatusBarPlugin {
  setOverlaysWebView?: (opts: { overlay: boolean }) => Promise<void>;
  setBackgroundColor?: (opts: { color: string }) => Promise<void>;
  setStyle?: (opts: { style: 'LIGHT' | 'DARK' | 'DEFAULT' }) => Promise<void>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    FirebaseAuthentication?: CapacitorFirebaseAuthPlugin;
    StatusBar?: CapacitorStatusBarPlugin;
  };
}

function getCapacitor(): CapacitorGlobal | undefined {
  return (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
}

export function isNativeAndroidApp(): boolean {
  const cap = getCapacitor();
  return Boolean(cap?.isNativePlatform?.() && cap?.getPlatform?.() === 'android');
}

export async function configureNativeChrome(): Promise<void> {
  const cap = getCapacitor();
  if (!cap?.isNativePlatform?.()) return;

  document.documentElement.classList.add('capacitor-native');
  const sb = cap.Plugins?.StatusBar;
  if (!sb) return;
  try {
    await sb.setOverlaysWebView?.({ overlay: false });
    await sb.setBackgroundColor?.({ color: '#FFFFFF' });
    // LIGHT = dark icons on light (#FFFFFF) background in Capacitor StatusBar
    await sb.setStyle?.({ style: 'LIGHT' });
  } catch {
    // Ignore on unsupported devices
  }
}

export async function signInWithGoogleNativeOrWeb(
  auth: Auth,
  googleProvider: GoogleAuthProvider,
): Promise<void> {
  const cap = getCapacitor();
  const isNative = Boolean(cap?.isNativePlatform?.());

  if (isNative) {
    const fbPlugin = cap?.Plugins?.FirebaseAuthentication;
    if (!fbPlugin) {
      throw new Error(
        'Native Google Sign-In plugin is not initialized in this APK build. Rebuild the APK using the latest GitHub Actions workflow.',
      );
    }

    try {
      const result = await fbPlugin.signInWithGoogle({ useCredentialManager: true });
      const idToken = result?.credential?.idToken;
      if (!idToken) {
        throw new Error(
          'Google Sign-In did not return an ID token. Verify google-services.json, SHA-1/SHA-256 fingerprint, and default_web_client_id in Firebase Console (see GOOGLE_SIGNIN_APK_SETUP.md).',
        );
      }
      const credential = GoogleAuthProvider.credential(idToken);
      await signInWithCredential(auth, credential);
      return;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('cancel')) {
        throw new Error('Google Sign-In was cancelled.');
      }
      throw new Error(
        `Google Sign-In inside APK failed: ${msg}. Make sure Android app (com.mishkat.panelshop) with SHA-1 & SHA-256 is added in Firebase Console and GOOGLE_SERVICES_JSON is set in GitHub.`,
      );
    }
  }

  // Standard Web / PWA flow
  await signInWithPopup(auth, googleProvider);
}

export async function signOutNativeSafe(): Promise<void> {
  const cap = getCapacitor();
  if (cap?.isNativePlatform?.() && cap.Plugins?.FirebaseAuthentication) {
    try {
      await cap.Plugins.FirebaseAuthentication.signOut();
    } catch {
      // Ignore native sign-out errors
    }
  }
}
