import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AppLanguage, Translations, isRtlLanguage } from '../data/i18n';
import { AuthModalMode, useAuth } from '../contexts/AuthContext';
import { BrandLogo } from './BrandLogo';
import { SlidingSegmentedControl } from './MotionPrimitives';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthModalMode;
  language: AppLanguage;
  onClose: () => void;
  onAuthenticated?: () => void;
  onContinueAsGuest?: () => void;
  t: Translations;
}

const GoogleIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
    />
  </svg>
);

const AppleIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current" aria-hidden="true">
    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
  </svg>
);

const GitHubIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current" aria-hidden="true">
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);

function formatFirebaseAuthError(err: any, t: Translations): string {
  const code = typeof err?.code === 'string' ? err.code : '';
  const msg = typeof err?.message === 'string' ? err.message : '';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return t.authErrPopupClosed;
  }
  if (code === 'auth/popup-blocked') {
    return t.authErrPopupBlocked;
  }
  if (code === 'auth/operation-not-allowed') {
    return t.authErrOperationNotAllowed;
  }
  if (code === 'auth/unauthorized-domain') {
    return t.authErrUnauthorizedDomain;
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return t.authErrAccountExists;
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return t.authErrInvalidCredential;
  }
  if (code === 'auth/email-already-in-use') {
    return t.authErrEmailInUse;
  }
  if (code === 'auth/weak-password') {
    return t.authErrWeakPassword;
  }
  if (code === 'auth/invalid-email') {
    return t.authErrInvalidEmail;
  }
  if (code === 'auth/too-many-requests') {
    return t.authErrTooManyRequests;
  }
  return msg || t.authErrGeneric;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'login',
  language,
  onClose,
  onAuthenticated,
  onContinueAsGuest,
  t,
}) => {
  const {
    signInWithGoogle,
    signInWithApple,
    signInWithGithub,
    signInWithEmail,
    signUpWithEmail,
    resetPasswordWithEmail,
  } = useAuth();

  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busyProvider, setBusyProvider] = useState<
    null | 'google' | 'apple' | 'github' | 'email'
  >(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPassword('');
      setShowPassword(false);
      return;
    }
    setMode(initialMode);
    setErrorMsg(null);
    setStatusMsg(null);
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyProvider) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, busyProvider, onClose]);

  if (!isOpen) return null;

  const isRtl = isRtlLanguage(language);
  const isBusy = busyProvider !== null;

  const handleSocialAuth = async (provider: 'google' | 'apple' | 'github') => {
    setErrorMsg(null);
    setStatusMsg(null);
    setBusyProvider(provider);
    try {
      if (provider === 'google') await signInWithGoogle();
      else if (provider === 'apple') await signInWithApple();
      else await signInWithGithub();
      onAuthenticated?.();
      onClose();
    } catch (err: any) {
      setErrorMsg(formatFirebaseAuthError(err, t));
    } finally {
      setBusyProvider(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setBusyProvider('email');

    try {
      if (mode === 'forgot') {
        await resetPasswordWithEmail(email);
        setStatusMsg(t.resetPasswordSentMsg);
        return;
      }
      if (mode === 'signup') {
        await signUpWithEmail(name, email, password);
        onAuthenticated?.();
        onClose();
        return;
      }
      await signInWithEmail(email, password);
      onAuthenticated?.();
      onClose();
    } catch (err: any) {
      setErrorMsg(formatFirebaseAuthError(err, t));
    } finally {
      setBusyProvider(null);
    }
  };

  const switchMode = (next: AuthModalMode) => {
    setMode(next);
    setPassword('');
    setShowPassword(false);
    setErrorMsg(null);
    setStatusMsg(null);
    window.setTimeout(() => emailInputRef.current?.focus({ preventScroll: true }), 40);
  };

  const handleGuestContinue = () => {
    if (isBusy || !onContinueAsGuest) return;
    onContinueAsGuest();
    onClose();
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bayan-auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <div className="bayan-modal-origin-in relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#12151C] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo borderless className="w-8 h-8 shrink-0" alt={t.brandName} />
            <div className="min-w-0">
              <h2
                id="bayan-auth-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white truncate"
              >
                {mode === 'signup'
                  ? t.createAccountBtn
                  : mode === 'forgot'
                  ? t.forgotPasswordLabel
                  : t.signIn}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                {mode === 'signup' ? t.signUpModalSubtitle : t.signInModalSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label={t.close}
            className="bayan-squash-press w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 text-xs text-red-700 dark:text-red-200 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {statusMsg && (
            <div
              role="status"
              className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{statusMsg}</span>
            </div>
          )}

          {/* Federated OAuth Providers: Google, Apple, GitHub */}
          {mode !== 'forgot' && (
            <>
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleSocialAuth('google')}
                  className="bayan-squash-press w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#171B24] hover:bg-slate-50 dark:hover:bg-[#1E2330] text-slate-900 dark:text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 shadow-sm transition-colors disabled:opacity-60"
                >
                  {busyProvider === 'google' ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <GoogleIcon />
                  )}
                  <span>{t.signInWithGoogle}</span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleSocialAuth('apple')}
                  className="bayan-squash-press w-full py-2.5 px-4 rounded-xl border border-slate-900 dark:border-white/20 bg-slate-950 hover:bg-slate-900 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-slate-950 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 shadow-sm transition-colors disabled:opacity-60"
                >
                  {busyProvider === 'apple' ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <AppleIcon />
                  )}
                  <span>{t.signInWithApple}</span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleSocialAuth('github')}
                  className="bayan-squash-press w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-white/15 bg-[#24292F] hover:bg-[#1B1F23] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 shadow-sm transition-colors disabled:opacity-60"
                >
                  {busyProvider === 'github' ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <GitHubIcon />
                  )}
                  <span>{t.signInWithGithub}</span>
                </button>
              </div>

              <div className="relative flex items-center justify-center">
                <div className="w-full border-t border-slate-200 dark:border-white/10" />
                <span className="px-3 bg-white dark:bg-[#12151C] text-[11px] font-medium text-slate-400 dark:text-zinc-500 whitespace-nowrap">
                  {t.orContinueWithEmail}
                </span>
              </div>
            </>
          )}

          {/* Email / Password Mode Switcher */}
          {mode !== 'forgot' && (
            <SlidingSegmentedControl
              value={mode}
              onChange={(next) => switchMode(next)}
              className="grid p-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F14]"
              buttonClassName="py-1.5 px-3 rounded-lg text-xs font-semibold"
              indicatorClassName="bg-white dark:bg-[#1E2330] shadow-sm rounded-lg"
              options={[
                { id: 'login', label: t.signIn },
                { id: 'signup', label: t.createAccountBtn },
              ]}
            />
          )}

          {/* Email / Password Form */}
          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="bayan-modal-name"
                  className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1"
                >
                  {t.authFullNameLabel}
                </label>
                <div className="relative">
                  <UserIcon
                    className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="bayan-modal-name"
                    type="text"
                    required
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.authFullNamePlaceholder}
                    className="w-full ps-9 pe-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F14] text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#C9963B]"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="bayan-modal-email"
                className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1"
              >
                {t.authEmailLabel}
              </label>
              <div className="relative">
                <Mail
                  className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={emailInputRef}
                  id="bayan-modal-email"
                  type="email"
                  dir="ltr"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full ps-9 pe-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F14] text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#C9963B]"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="bayan-modal-password"
                    className="block text-xs font-medium text-slate-700 dark:text-zinc-300"
                  >
                    {t.authPasswordLabel}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-[11px] font-medium text-[#B8862D] dark:text-[#D4A853] hover:underline"
                    >
                      {t.forgotPasswordLabel}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock
                    className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="bayan-modal-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full ps-9 pe-10 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F14] text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#C9963B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={t.authPasswordLabel}
                    aria-pressed={showPassword}
                    className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
                  >
                    {showPassword ? (
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isBusy}
              className="bayan-cta-anticipation w-full py-2.5 px-4 rounded-xl bg-[#C9963B] hover:bg-[#B5832E] dark:bg-[#D4A853] dark:hover:bg-[#E0B96B] text-white dark:text-[#0D0F14] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-60"
            >
              {busyProvider === 'email' && (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {mode === 'signup'
                  ? t.createAccountBtn
                  : mode === 'forgot'
                  ? t.forgotPasswordLabel
                  : t.signIn}
              </span>
            </button>

            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full py-1.5 text-xs font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
              >
                {t.authBackToSignIn}
              </button>
            )}
          </form>

          {onContinueAsGuest && mode !== 'forgot' && (
            <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={handleGuestContinue}
                className="bayan-squash-press w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#171B24] hover:border-[#B8862D] dark:hover:border-[#D4A853] hover:bg-slate-100/80 dark:hover:bg-[#1E2330] text-slate-800 dark:text-zinc-100 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <Compass className="w-4 h-4 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />
                <span>{t.tryAsGuestBtn}</span>
              </button>
              <p className="text-[11px] text-center text-slate-500 dark:text-zinc-400 leading-relaxed">
                {t.tryAsGuestHint}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
