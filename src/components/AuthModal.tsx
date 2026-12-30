import { useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { ArrowLeft, Loader2, Lock, Mail, Phone, User, X } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { extractFriendlyError } from '../utils/format';
import { signInWithGoogleNativeOrWeb } from '../utils/nativeAuth';
import { ImageWithFallback } from './ImageWithFallback';

interface Props {
  open: boolean;
  onClose: () => void;
  logoUrl: string;
  shopName: string;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
  onPhoneCaptured?: (phone: string, displayName: string) => void;
  onAuthSuccess?: (user: FirebaseUser) => void;
}

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthModal({
  open,
  onClose,
  logoUrl,
  shopName,
  onToast,
  onPhoneCaptured,
  onAuthSuccess,
}: Props) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const signedInUser = await signInWithGoogleNativeOrWeb(auth, googleProvider);
      onAuthSuccess?.(signedInUser);
      onToast('success', 'Signed in with Google successfully.');
      onClose();
    } catch (err) {
      const rawMsg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null
            ? JSON.stringify(err)
            : String(err);
      setError(rawMsg || 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setInfo('');
    try {
      if (mode === 'login') {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        onAuthSuccess?.(cred.user);
        onToast('success', 'Welcome back!');
        onClose();
      } else if (mode === 'register') {
        if (!name.trim()) {
          throw new Error('Please enter your full name.');
        }
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: name.trim() });
        if (onPhoneCaptured) onPhoneCaptured(phone.trim(), name.trim());
        await sendEmailVerification(cred.user);
        setInfo(
          'Account created! We sent a verification link to your email. Please verify your email before placing orders or adding funds.',
        );
        onToast('success', 'Account created! Please verify your email.');
      } else {
        if (!email.trim()) throw new Error('Please enter your email address.');
        await sendPasswordResetEmail(auth, email.trim());
        setInfo('Password reset link sent. Please check your email inbox (and spam folder).');
        onToast('success', 'Password reset email sent.');
      }
    } catch (err) {
      setError(extractFriendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in or Register"
    >
      <div className="w-full sm:max-w-md bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            <ImageWithFallback
              src={logoUrl}
              alt={shopName}
              className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-xl font-bold tracking-wide uppercase text-[#0F172A] leading-none truncate">
                {mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Account'
                    : 'Reset Password'}
              </h2>
              <p className="text-xs text-slate-500 truncate mt-0.5">{shopName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:text-[#0F172A] hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82dvh] overflow-y-auto">
          {mode !== 'forgot' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleSignIn}
                className="w-full min-h-[48px] flex items-center justify-center gap-3 px-4 py-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0F172A] font-semibold text-sm shadow-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.8c-.2-.8-.4-1.8-.4-2.8s.1-2 .4-2.8L1.6 6.4C.6 8.2 0 10 0 12s.6 3.8 1.6 5.6l3.7-2.8z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23z"
                  />
                </svg>
                Continue with Google
              </button>

              <div className="flex items-center gap-3 text-xs text-slate-400">
                <div className="flex-1 h-px bg-slate-200" />
                <span>or use email</span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>
            </>
          )}

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-800 leading-relaxed">
              {error}
            </div>
          )}

          {info && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-800 leading-relaxed">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Full Name</span>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none transition-colors"
                    />
                  </div>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Phone Number</span>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      maxLength={30}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none transition-colors"
                    />
                  </div>
                </label>
              </>
            )}

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Email Address</span>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none transition-colors"
                />
              </div>
            </label>

            {mode !== 'forgot' && (
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Password</span>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-300 focus:border-[#E50914] focus:bg-white text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none transition-colors"
                  />
                </div>
              </label>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#E50914] hover:bg-[#C40812] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Account'
                  : 'Send Reset Link'}
            </button>
          </form>

          <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
            {mode === 'login' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setInfo('');
                    setMode('forgot');
                  }}
                  className="hover:text-[#0F172A] transition-colors cursor-pointer"
                >
                  Forgot password?
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setInfo('');
                    setMode('register');
                  }}
                  className="text-[#E50914] hover:text-[#C40812] font-bold transition-colors cursor-pointer"
                >
                  Create account
                </button>
              </>
            )}

            {mode === 'register' && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfo('');
                  setMode('login');
                }}
                className="text-slate-700 hover:text-[#0F172A] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Already have an account? Sign in
              </button>
            )}

            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfo('');
                  setMode('login');
                }}
                className="text-slate-700 hover:text-[#0F172A] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
