import React, { useEffect, useState } from 'react';
import {
  X,
  Sun,
  Moon,
  Languages,
  ShieldCheck,
  KeyRound,
  LogOut,
  LogIn,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Activity,
  Copy,
  Check,
  Laptop,
  ChevronDown,
  MessageSquarePlus,
  Trash2,
  Download,
  Mail,
} from 'lucide-react';
import { AppLanguage, AppTheme, Translations } from '../data/i18n';
import { getUnloadedVersesCopy } from '../data/unloadedVersesI18n';
import {
  PeakEndWinBadge,
  SlidingSegmentedControl,
  SmoothToggle,
} from './MotionPrimitives';
import { LanguagePicker } from './LanguagePicker';
import { PWAInstallButton } from './PWAInstallButton';
import {
  ActiveSessionInfo,
  AuthUser,
  SecurityAuditEvent,
  SUGGESTIONS_EMAIL,
  SuggestionCategory,
  SuggestionItem,
  changePassword,
  deleteSuggestion,
  disableTwoFactor,
  enableTwoFactor,
  fetchSuggestions,
  logoutAllSessions,
  revokeActiveSession,
  setupTwoFactor,
  submitSuggestion,
} from '../services/authClient';
import {
  appleProvider,
  auth,
  deleteFirebaseUserProfileDoc,
  githubProvider,
  googleProvider,
} from '../firebase';
import {
  EmailAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { sanitizeMediaUrl } from '../utils/safeUrl';

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  autoFitDuration: boolean;
  onToggleAutoFit: (val: boolean) => void;
  currentUser: AuthUser | null;
  sessionCount: number;
  twoFactorEnabled: boolean;
  onOpenLogin: () => void;
  onOpenPrivacy?: () => void;
  onSignOut?: () => Promise<void> | void;
  onUserUpdated: (user: AuthUser | null) => void;
  onRefreshSession: () => void;
  t: Translations;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  isOpen,
  onClose,
  theme,
  onChangeTheme,
  language,
  onChangeLanguage,
  autoFitDuration,
  onToggleAutoFit,
  currentUser,
  sessionCount,
  twoFactorEnabled,
  onOpenLogin,
  onOpenPrivacy,
  onSignOut,
  onUserUpdated,
  onRefreshSession,
  t,
}) => {
  const [showChangePw, setShowChangePw] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  // Account delete state (GDPR right to erasure)
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [deletePw, setDeletePw] = useState('');

  // 2FA state
  const [twoFactorStep, setTwoFactorStep] = useState<'idle' | 'password' | 'verify' | 'disable'>('idle');
  const [twoFactorPw, setTwoFactorPw] = useState('');
  const [pendingSecret, setPendingSecret] = useState<string>('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [copiedTarget, setCopiedTarget] = useState<'secret' | 'codes' | null>(null);

  // Recent security activity & active sessions
  const [auditEvents, setAuditEvents] = useState<SecurityAuditEvent[]>([]);
  const [sessionsList, setSessionsList] = useState<ActiveSessionInfo[]>([]);

  const [secBusy, setSecBusy] = useState(false);
  const [secError, setSecError] = useState<string | null>(null);
  const [secStatus, setSecStatus] = useState<string | null>(null);
  const [isAccountSecurityOpen, setIsAccountSecurityOpen] = useState(false);

  // Visitor & User Suggestions state
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [sugCategory, setSugCategory] = useState<SuggestionCategory>('feature');
  const [sugMessage, setSugMessage] = useState('');
  const [sugContact, setSugContact] = useState('');
  const [sugConsent, setSugConsent] = useState(false);
  const [sugBusy, setSugBusy] = useState(false);
  const [sugError, setSugError] = useState<string | null>(null);
  const [sugSuccess, setSugSuccess] = useState<string | null>(null);
  const [sugMailtoUrl, setSugMailtoUrl] = useState<string | null>(null);
  const [sugCopyText, setSugCopyText] = useState<string>('');
  const [sugCopied, setSugCopied] = useState(false);
  const [sentSuggestions, setSentSuggestions] = useState<SuggestionItem[]>([]);
  const [isSuggestionsOwner, setIsSuggestionsOwner] = useState(false);

  const drawerPanelRef = React.useRef<HTMLDivElement | null>(null);
  const secPanelCardRef = React.useRef<HTMLDivElement | null>(null);
  const sugFormRef = React.useRef<HTMLFormElement | null>(null);
  const copyTimerRef = React.useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const triggerShake = (el: HTMLElement | null) => {
    if (!el) return;
    el.classList.remove('bayan-shake');
    void el.offsetWidth;
    el.classList.add('bayan-shake');
  };

  const loadSecurityTelemetry = () => {
    // Telemetry only applies to legacy cookie sessions; Firebase sessions manage auth via Firebase Auth
  };

  useEffect(() => {
    const panel = drawerPanelRef.current as (HTMLDivElement & { inert?: boolean }) | null;
    if (panel) {
      panel.inert = !isOpen;
    }
    if (!isOpen) {
      setIsAccountSecurityOpen(false);
      setIsSuggestionsOpen(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    if (!currentUser) {
      setAuditEvents([]);
      setSessionsList([]);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, currentUser, onClose]);

  useEffect(() => {
    if (isOpen && isSuggestionsOpen && currentUser) {
      fetchSuggestions()
        .then((res) => {
          setSentSuggestions(res.suggestions);
          setIsSuggestionsOwner(res.isOwner);
        })
        .catch(() => {});
    } else if (!currentUser) {
      setIsSuggestionsOwner(false);
    }
  }, [isOpen, isSuggestionsOpen, currentUser]);

  const copyText = async (text: string, target: 'secret' | 'codes') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedTarget((cur) => (cur === target ? null : cur));
      }, 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecError(null);
    setSecStatus(null);
    if (newPw !== confirmPw) {
      setSecError(t.passwordsMismatchError);
      triggerShake(secPanelCardRef.current);
      return;
    }
    setSecBusy(true);
    try {
      const updatedUser = await changePassword({
        currentPassword: currentPw,
        newPassword: newPw,
      });
      onUserUpdated(updatedUser);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setShowChangePw(false);
      setSecStatus(t.passwordUpdatedMsg);
      onRefreshSession();
      loadSecurityTelemetry();
    } catch (err: any) {
      setSecError(err?.message || t.passwordChangeFailedError);
      triggerShake(secPanelCardRef.current);
    } finally {
      setSecBusy(false);
    }
  };

  const handleStart2FASetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecError(null);
    setSecStatus(null);
    setSecBusy(true);
    try {
      const { secretBase32 } = await setupTwoFactor(twoFactorPw);
      setPendingSecret(secretBase32);
      setTwoFactorPw('');
      setTwoFactorCode('');
      setTwoFactorStep('verify');
    } catch (err: any) {
      setSecError(err?.message || t.twoFactorSetupFailedError);
      triggerShake(secPanelCardRef.current);
    } finally {
      setSecBusy(false);
    }
  };

  const handleConfirm2FAEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecError(null);
    setSecBusy(true);
    try {
      const res = await enableTwoFactor(twoFactorCode);
      setRecoveryCodes(res.recoveryCodes);
      setPendingSecret('');
      setTwoFactorCode('');
      setTwoFactorStep('idle');
      setSecStatus(t.twoFactorEnabledStatus);
      onRefreshSession();
      loadSecurityTelemetry();
    } catch (err: any) {
      setSecError(err?.message || t.twoFactorInvalidCodeError);
      triggerShake(secPanelCardRef.current);
    } finally {
      setSecBusy(false);
    }
  };

  const handleDisable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecError(null);
    setSecBusy(true);
    try {
      await disableTwoFactor(twoFactorPw, twoFactorCode);
      setTwoFactorPw('');
      setTwoFactorCode('');
      setTwoFactorStep('idle');
      setRecoveryCodes(null);
      setSecStatus(t.twoFactorDisabledStatus);
      onRefreshSession();
      loadSecurityTelemetry();
    } catch (err: any) {
      setSecError(err?.message || t.twoFactorDisableFailedError);
      triggerShake(secPanelCardRef.current);
    } finally {
      setSecBusy(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setSecError(null);
    setSecStatus(null);
    setSecBusy(true);
    try {
      const res = await revokeActiveSession(sessionId);
      if (res.revokedCurrent) {
        onUserUpdated(null);
        return;
      }
      onRefreshSession();
      loadSecurityTelemetry();
    } catch (err: any) {
      setSecError(err?.message || t.revokeSessionsFailedError);
    } finally {
      setSecBusy(false);
    }
  };

  const handleSignOutCurrent = async () => {
    setSecError(null);
    setSecStatus(null);
    setSecBusy(true);
    try {
      if (onSignOut) {
        await onSignOut();
      } else {
        onUserUpdated(null);
      }
      setShowChangePw(false);
      setTwoFactorStep('idle');
      setRecoveryCodes(null);
      setSessionsList([]);
      setAuditEvents([]);
      setIsAccountSecurityOpen(false);
    } catch (err: any) {
      setSecError(err?.message || t.revokeSessionsFailedError);
    } finally {
      setSecBusy(false);
    }
  };

  const handleSignOutAll = async () => {
    setSecError(null);
    setSecStatus(null);
    setSecBusy(true);
    try {
      await logoutAllSessions();
      onUserUpdated(null);
      setShowChangePw(false);
      setTwoFactorStep('idle');
      setRecoveryCodes(null);
      setSessionsList([]);
      setAuditEvents([]);
    } catch (err: any) {
      setSecError(err?.message || t.revokeSessionsFailedError);
    } finally {
      setSecBusy(false);
    }
  };

  const handleExportMyData = async () => {
    if (!currentUser) return;
    setSecError(null);
    setSecStatus(null);
    setSecBusy(true);
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        user: {
          uid: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
          providerId: currentUser.providerId || 'firebase',
        },
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'bayanframes-my-data.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setSecStatus(t.dataExportedMsg);
    } catch (err: any) {
      setSecError(err?.message || t.revokeSessionsFailedError);
    } finally {
      setSecBusy(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecError(null);
    setSecStatus(null);
    setSecBusy(true);
    try {
      const fbUser = auth.currentUser;
      if (fbUser) {
        const hasPasswordProvider = fbUser.providerData.some((p) => p.providerId === 'password');
        if (hasPasswordProvider && fbUser.email) {
          await reauthenticateWithCredential(
            fbUser,
            EmailAuthProvider.credential(fbUser.email, deletePw)
          );
        } else {
          const lastSignInMs = fbUser.metadata?.lastSignInTime
            ? Date.parse(fbUser.metadata.lastSignInTime)
            : 0;
          const isRecentLogin =
            Number.isFinite(lastSignInMs) &&
            lastSignInMs > 0 &&
            Date.now() - lastSignInMs < 4 * 60 * 1000;
          if (!isRecentLogin) {
            const primaryProvider = fbUser.providerData?.[0]?.providerId;
            if (primaryProvider === 'apple.com') {
              await reauthenticateWithPopup(fbUser, appleProvider);
            } else if (primaryProvider === 'github.com') {
              await reauthenticateWithPopup(fbUser, githubProvider);
            } else {
              await reauthenticateWithPopup(fbUser, googleProvider);
            }
          }
        }

        await deleteFirebaseUserProfileDoc(fbUser.uid).catch(() => {});
        await deleteUser(fbUser);
      }
      setDeletePw('');
      setShowDeleteAccount(false);
      setShowChangePw(false);
      setTwoFactorStep('idle');
      setRecoveryCodes(null);
      setSessionsList([]);
      setAuditEvents([]);
      setSentSuggestions([]);
      setIsAccountSecurityOpen(false);
      onUserUpdated(null);
    } catch (err: any) {
      setSecError(err?.message || t.deleteAccountFailedError);
      triggerShake(secPanelCardRef.current);
    } finally {
      setSecBusy(false);
    }
  };

  const buildSuggestionMailto = (
    recipient: string,
    category: SuggestionCategory,
    message: string,
    contact?: string
  ) => {
    const categoryLabel =
      category === 'reciter'
        ? 'Reciter'
        : category === 'design'
        ? 'Design'
        : category === 'bug'
        ? 'Bug Report'
        : 'Feature Idea';
    const subject = `[BayanFrames Suggestion · ${categoryLabel}]`;
    const bodyLines = [
      `Category: ${categoryLabel}`,
      `From: ${contact || 'Visitor'}`,
      '',
      message,
    ];
    const body = bodyLines.join('\n');
    return {
      mailtoUrl: `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
      plainText: `${subject}\n${body}`,
    };
  };

  const handleSuggestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSugError(null);
    setSugSuccess(null);
    setSugMailtoUrl(null);
    setSugCopied(false);
    const trimmed = sugMessage.trim();
    if (trimmed.length < 5) {
      setSugError(t.suggestionTooShortError);
      triggerShake(sugFormRef.current);
      return;
    }
    if (!sugConsent) {
      setSugError(t.suggestionConsentError);
      triggerShake(sugFormRef.current);
      return;
    }
    setSugBusy(true);
    const senderContact = sugContact.trim() || currentUser?.email || undefined;
    try {
      const res = await submitSuggestion({
        category: sugCategory,
        message: trimmed,
        contact: senderContact,
        consentAccepted: sugConsent,
      });
      const recipient = res?.recipientEmail || SUGGESTIONS_EMAIL;
      const deliveredByEmail = Boolean(res?.deliveredVia?.includes('email'));
      const { mailtoUrl, plainText } = buildSuggestionMailto(
        recipient,
        sugCategory,
        trimmed,
        senderContact
      );

      setSugMessage('');
      setSugContact('');
      setSugConsent(false);
      if (res?.suggestion) {
        setSentSuggestions((prev) => [res.suggestion, ...prev.filter((item) => item.id !== res.suggestion.id)]);
      }

      if (deliveredByEmail) {
        setSugSuccess(`Sent to ${recipient}`);
      } else {
        setSugCopyText(plainText);
        setSugMailtoUrl(mailtoUrl);
        setSugSuccess(`Ready to email ${recipient}`);
        // Open default email app with pre-filled draft (safe anchor click avoids popup blockers)
        const mailLink = document.createElement('a');
        mailLink.href = mailtoUrl;
        mailLink.style.display = 'none';
        document.body.appendChild(mailLink);
        mailLink.click();
        document.body.removeChild(mailLink);
      }
    } catch (err: any) {
      setSugError(err?.message || t.suggestionFailedError);
      triggerShake(sugFormRef.current);
    } finally {
      setSugBusy(false);
    }
  };

  const handleCopySuggestionDraft = async () => {
    if (!sugCopyText) return;
    try {
      await navigator.clipboard.writeText(sugCopyText);
      setSugCopied(true);
      window.setTimeout(() => setSugCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDeleteSuggestion = async (id: string) => {
    try {
      await deleteSuggestion(id);
      setSentSuggestions((prev) => prev.filter((item) => item.id !== id));
    } catch {
      // Ignore unauthorized or already deleted item
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-end ${
        isOpen ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-hidden={!isOpen}
      aria-label={t.settings}
    >
      {/* Interruptible Backdrop */}
      <button
        type="button"
        onClick={onClose}
        tabIndex={isOpen ? 0 : -1}
        aria-label={t.close}
        className={`fixed inset-0 bg-black/50 backdrop-blur-[1px] transition-opacity duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Interruptible Slide-over Drawer Panel */}
      <div
        ref={drawerPanelRef}
        className={`relative z-10 w-full max-w-sm bg-white dark:bg-[#14171F] border-s border-slate-200 dark:border-white/10 shadow-2xl flex flex-col h-full will-change-transform transition-transform duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen
            ? 'translate-x-0 pointer-events-auto'
            : 'ltr:translate-x-full rtl:-translate-x-full pointer-events-none'
        }`}
      >
        <div className="h-14 px-5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {t.settings}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="bayan-squash-press w-10 h-10 rounded-lg text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Theme Switcher */}
          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              {t.themeLabel}
            </span>
            <SlidingSegmentedControl
              value={theme}
              onChange={onChangeTheme}
              ariaLabel={t.themeLabel}
              className="grid p-1 rounded-xl bg-slate-100 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/10"
              buttonClassName="py-2.5 px-3 text-xs font-semibold rounded-lg"
              indicatorClassName="bg-white dark:bg-[#1E2330] shadow-sm rounded-lg"
              options={[
                { id: 'dark', label: t.themeDark, icon: <Moon className="w-3.5 h-3.5" aria-hidden="true" /> },
                { id: 'light', label: t.themeLight, icon: <Sun className="w-3.5 h-3.5" aria-hidden="true" /> },
              ]}
            />
          </div>

          {/* Language Switcher */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-[#B8862D] dark:text-[#D4A853]" />
              <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                {t.languageLabel}
              </span>
            </div>
            <LanguagePicker
              value={language}
              onChange={onChangeLanguage}
              ariaLabel={t.languageLabel}
              variant="panel"
              align="start"
            />
          </div>

          {/* Editor Preferences */}
          <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-3">
            <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block">
              {t.editorPrefs}
            </span>
            <div className="flex items-center justify-between gap-3 text-xs text-slate-700 dark:text-zinc-300">
              <label htmlFor="settings-autofit-toggle" className="cursor-pointer flex-1 py-1">
                {t.autoFitTiming}
              </label>
              <SmoothToggle
                id="settings-autofit-toggle"
                checked={autoFitDuration}
                onChange={onToggleAutoFit}
                ariaLabel={t.autoFitTiming}
              />
            </div>
            <div className="pt-1">
              <PWAInstallButton variant="panel" language={language} />
            </div>
          </div>

          {/* Account & Security Section */}
          <div className="pt-4 border-t border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => setIsAccountSecurityOpen((v) => !v)}
              aria-expanded={isAccountSecurityOpen}
              aria-controls="settings-account-security-panel"
              className={`bayan-squash-press group w-full flex items-center justify-between gap-2 px-3 py-2.5 text-start rounded-xl border ${
                isAccountSecurityOpen
                  ? 'border-[#C9963B]/75 dark:border-[#D4A853]/75 bg-white dark:bg-[#14171F] shadow-sm'
                  : 'border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F14] hover:border-slate-300 dark:hover:border-white/30'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200 truncate">
                  {t.accountSecurityTitle}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {currentUser && twoFactorEnabled && (
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {t.twoFactorEnabledBadge}
                  </span>
                )}
                <span className="bayan-arrow-bob inline-flex items-center justify-center">
                  <ChevronDown
                    className={`w-4 h-4 transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                      isAccountSecurityOpen
                        ? 'rotate-180 text-[#C9963B] dark:text-[#D4A853]'
                        : 'rotate-0 text-slate-500 dark:text-zinc-400 group-hover:text-slate-700 dark:group-hover:text-zinc-200'
                    }`}
                    aria-hidden="true"
                  />
                </span>
              </div>
            </button>

            <div
              id="settings-account-security-panel"
              aria-hidden={!isAccountSecurityOpen}
              className={`grid transition-[grid-template-rows,opacity,margin] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isAccountSecurityOpen
                  ? 'grid-rows-[1fr] opacity-100 mt-3'
                  : 'grid-rows-[0fr] opacity-0 mt-0 pointer-events-none'
              }`}
            >
              <div
                ref={secPanelCardRef}
                className={`overflow-hidden space-y-3 transition-[transform,visibility] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  isAccountSecurityOpen ? 'translate-y-0 visible' : '-translate-y-2 invisible'
                }`}
              >

            {secError && (
              <div
                role="alert"
                className="p-2.5 rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 text-[11px] text-red-700 dark:text-red-200 flex items-start gap-2"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{secError}</span>
              </div>
            )}

            {secStatus && (
              <div
                role="status"
                className="p-2.5 rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-[11px] text-emerald-800 dark:text-emerald-200 flex items-start gap-2"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{secStatus}</span>
              </div>
            )}

            {recoveryCodes && (
              <div className="p-3 rounded-xl border border-amber-300/60 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                    {t.backupRecoveryTitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => copyText(recoveryCodes.join('\n'), 'codes')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-amber-400/50 text-[10px] font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-amber-500/20 shrink-0"
                  >
                    {copiedTarget === 'codes' ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedTarget === 'codes' ? t.copiedBtn : t.copyBtn}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] text-slate-800 dark:text-zinc-100">
                  {recoveryCodes.map((c) => (
                    <span
                      key={c}
                      dir="ltr"
                      className="px-2 py-1 rounded bg-white/80 dark:bg-black/30 text-center"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {currentUser ? (
              <div className="space-y-3">
                <div className="space-y-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F14] p-3">
                  <div className="flex items-center gap-3">
                    {(() => {
                      const safeAvatar = sanitizeMediaUrl(currentUser.photoURL, {
                        allowBlob: false,
                        allowRelative: true,
                        allowSafeDataImage: true,
                      });
                      return safeAvatar ? (
                        <img
                          src={safeAvatar}
                          alt={currentUser.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-white/15 shrink-0"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="w-10 h-10 rounded-full bg-[#C9963B]/20 dark:bg-[#D4A853]/20 text-[#9E7122] dark:text-[#D4A853] text-sm font-bold flex items-center justify-center shrink-0"
                        >
                          {(currentUser.name || currentUser.email || 'U').slice(0, 2).toUpperCase()}
                        </span>
                      );
                    })()}
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        {t.signedInAsLabel}
                      </p>
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {currentUser.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                        {currentUser.email}
                      </p>
                      {currentUser.providerId && (
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-400 pt-0.5 font-medium">
                          {t.signedInProviderLabel}{' '}
                          {currentUser.providerId === 'google.com'
                            ? 'Google'
                            : currentUser.providerId === 'apple.com'
                            ? 'Apple'
                            : currentUser.providerId === 'github.com'
                            ? 'GitHub'
                            : 'Email'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Account actions */}
                  {twoFactorStep === 'idle' && !showChangePw && !showDeleteAccount && (
                    <div className="flex flex-col gap-2 pt-1">
                      {currentUser.providerId === 'password' && currentUser.email && (
                        <button
                          type="button"
                          disabled={secBusy}
                          onClick={async () => {
                            setSecError(null);
                            setSecStatus(null);
                            setSecBusy(true);
                            try {
                              await sendPasswordResetEmail(auth, currentUser.email);
                              setSecStatus(t.resetPasswordSentMsg);
                            } catch (err: any) {
                              setSecError(err?.message || t.passwordChangeFailedError);
                            } finally {
                              setSecBusy(false);
                            }
                          }}
                          className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-xs font-medium text-slate-800 dark:text-zinc-200 hover:border-[#8C6114] dark:hover:border-[#D4A853] inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.changePasswordBtn}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={secBusy}
                        onClick={handleExportMyData}
                        className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-xs font-medium text-slate-800 dark:text-zinc-200 hover:border-[#8C6114] dark:hover:border-[#D4A853] disabled:opacity-50 inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.downloadMyDataBtn}</span>
                      </button>

                      <button
                        type="button"
                        disabled={secBusy}
                        onClick={handleSignOutCurrent}
                        className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-xs font-medium text-slate-800 dark:text-zinc-200 hover:border-red-300 dark:hover:border-red-500/40 hover:text-red-700 dark:hover:text-red-300 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.signOut}</span>
                      </button>

                      <button
                        type="button"
                        disabled={secBusy}
                        onClick={() => {
                          setSecError(null);
                          setSecStatus(null);
                          setDeletePw('');
                          setShowDeleteAccount(true);
                        }}
                        className="w-full py-2 px-3 rounded-lg border border-red-200 dark:border-red-500/25 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/10 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.deleteAccountBtn}</span>
                      </button>
                    </div>
                  )}

                  {showDeleteAccount && (
                    <form onSubmit={handleDeleteAccount} className="space-y-2.5 pt-1">
                      <p className="text-xs font-semibold text-red-700 dark:text-red-300">
                        {t.deleteAccountConfirmTitle}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-zinc-300 leading-relaxed">
                        {t.deleteAccountConfirmDesc}
                      </p>
                      {(!currentUser?.providerId || currentUser.providerId === 'password') && (
                        <input
                          id="settings-delete-pw"
                          type="password"
                          autoComplete="current-password"
                          placeholder={t.currentPasswordLabel}
                          value={deletePw}
                          onChange={(e) => setDeletePw(e.target.value)}
                          required
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-xs text-slate-900 dark:text-white outline-none focus:ring-1 focus:ring-red-500"
                        />
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={secBusy}
                          className="flex-1 py-2 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-50"
                        >
                          {t.deleteAccountConfirmBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowDeleteAccount(false);
                            setDeletePw('');
                            setSecError(null);
                          }}
                          className="py-2 px-3 rounded-lg border border-slate-200 dark:border-white/15 text-xs text-slate-700 dark:text-zinc-200"
                        >
                          {t.close}
                        </button>
                      </div>
                    </form>
                  )}

                  {twoFactorStep === 'password' && (
                    <form onSubmit={handleStart2FASetup} className="space-y-2.5 pt-1">
                      <label
                        htmlFor="settings-2fa-pw"
                        className="block text-[11px] font-semibold text-slate-700 dark:text-zinc-200"
                      >
                        {t.twoFactorTitle}
                      </label>
                      <input
                        id="settings-2fa-pw"
                        type="password"
                        autoComplete="current-password"
                        placeholder={t.currentPasswordLabel}
                        value={twoFactorPw}
                        onChange={(e) => setTwoFactorPw(e.target.value)}
                        required
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-xs text-slate-900 dark:text-white outline-none focus:ring-1 focus:ring-[#C9963B]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={secBusy}
                          className="flex-1 py-2 px-3 rounded-lg bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] text-xs font-semibold disabled:opacity-50"
                        >
                          {t.generateSecretBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setTwoFactorStep('idle')}
                          className="py-2 px-3 rounded-lg border border-slate-200 dark:border-white/15 text-xs text-slate-600 dark:text-zinc-300"
                        >
                          {t.close}
                        </button>
                      </div>
                    </form>
                  )}

                  {twoFactorStep === 'verify' && (
                    <form onSubmit={handleConfirm2FAEnable} className="space-y-2.5 pt-1">
                      <p className="text-[11px] text-slate-600 dark:text-zinc-300">
                        {t.addKeyAuthenticatorHint}
                      </p>
                      <div className="flex items-center gap-1.5 p-2 rounded-lg bg-white dark:bg-[#181C26] border border-slate-200 dark:border-white/15">
                        <span
                          dir="ltr"
                          className="flex-1 font-mono text-[11px] break-all select-all text-slate-900 dark:text-white"
                        >
                          {pendingSecret}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(pendingSecret, 'secret')}
                          aria-label={t.copyBtn}
                          className="shrink-0 p-1.5 rounded border border-slate-200 dark:border-white/15 text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white"
                        >
                          {copiedTarget === 'secret' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <label htmlFor="settings-2fa-code" className="sr-only">
                        {t.twoFactorCodeLabel}
                      </label>
                      <input
                        id="settings-2fa-code"
                        type="text"
                        dir="ltr"
                        inputMode="numeric"
                        placeholder={t.twoFactorCodeLabel}
                        value={twoFactorCode}
                        onChange={(e) => setTwoFactorCode(e.target.value)}
                        maxLength={8}
                        required
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-xs font-mono text-slate-900 dark:text-white outline-none focus:ring-1 focus:ring-[#C9963B]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={secBusy}
                          className="flex-1 py-2 px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold disabled:opacity-50"
                        >
                          {t.verifyActivateBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setTwoFactorStep('idle')}
                          className="py-2 px-3 rounded-lg border border-slate-200 dark:border-white/15 text-xs text-slate-600 dark:text-zinc-300"
                        >
                          {t.close}
                        </button>
                      </div>
                    </form>
                  )}

                  {twoFactorStep === 'disable' && (
                    <form onSubmit={handleDisable2FA} className="space-y-2.5 pt-1">
                      <label htmlFor="settings-disable-pw" className="sr-only">
                        {t.currentPasswordLabel}
                      </label>
                      <input
                        id="settings-disable-pw"
                        type="password"
                        autoComplete="current-password"
                        placeholder={t.currentPasswordLabel}
                        value={twoFactorPw}
                        onChange={(e) => setTwoFactorPw(e.target.value)}
                        required
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-xs text-slate-900 dark:text-white outline-none focus:ring-1 focus:ring-[#C9963B]"
                      />
                      <label htmlFor="settings-disable-code" className="sr-only">
                        {t.twoFactorCodeLabel}
                      </label>
                      <input
                        id="settings-disable-code"
                        type="text"
                        dir="ltr"
                        inputMode="numeric"
                        placeholder={t.twoFactorCodeLabel}
                        value={twoFactorCode}
                        onChange={(e) => setTwoFactorCode(e.target.value)}
                        maxLength={8}
                        required
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-xs font-mono text-slate-900 dark:text-white outline-none focus:ring-1 focus:ring-[#C9963B]"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={secBusy}
                          className="flex-1 py-2 px-3 rounded-lg bg-red-600 text-white text-xs font-semibold disabled:opacity-50"
                        >
                          {t.disableTwoFactorBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setTwoFactorStep('idle')}
                          className="py-2 px-3 rounded-lg border border-slate-200 dark:border-white/15 text-xs text-slate-600 dark:text-zinc-300"
                        >
                          {t.close}
                        </button>
                      </div>
                    </form>
                  )}

                  {showChangePw && (
                    <form onSubmit={handlePasswordUpdate} className="space-y-2.5 pt-1">
                      <div>
                        <label
                          htmlFor="settings-cur-pw"
                          className="block text-[11px] font-medium text-slate-600 dark:text-zinc-300 mb-1"
                        >
                          {t.currentPasswordLabel}
                        </label>
                        <input
                          id="settings-cur-pw"
                          type="password"
                          autoComplete="current-password"
                          value={currentPw}
                          onChange={(e) => setCurrentPw(e.target.value)}
                          required
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-xs text-slate-900 dark:text-white outline-none focus:ring-1 focus:ring-[#C9963B]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="settings-new-pw"
                          className="block text-[11px] font-medium text-slate-600 dark:text-zinc-300 mb-1"
                        >
                          {t.newPasswordLabel}
                        </label>
                        <input
                          id="settings-new-pw"
                          type="password"
                          autoComplete="new-password"
                          value={newPw}
                          onChange={(e) => setNewPw(e.target.value)}
                          minLength={8}
                          maxLength={128}
                          required
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-xs text-slate-900 dark:text-white outline-none focus:ring-1 focus:ring-[#C9963B]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="settings-confirm-pw"
                          className="block text-[11px] font-medium text-slate-600 dark:text-zinc-300 mb-1"
                        >
                          {t.confirmNewPasswordLabel}
                        </label>
                        <input
                          id="settings-confirm-pw"
                          type="password"
                          autoComplete="new-password"
                          value={confirmPw}
                          onChange={(e) => setConfirmPw(e.target.value)}
                          minLength={8}
                          maxLength={128}
                          required
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-xs text-slate-900 dark:text-white outline-none focus:ring-1 focus:ring-[#C9963B]"
                        />
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="submit"
                          disabled={secBusy}
                          className="flex-1 py-2 px-3 rounded-lg bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] text-xs font-semibold disabled:opacity-50"
                        >
                          {t.updatePasswordBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowChangePw(false);
                            setSecError(null);
                          }}
                          className="py-2 px-3 rounded-lg border border-slate-200 dark:border-white/15 text-xs text-slate-600 dark:text-zinc-300"
                        >
                          {t.close}
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Active Devices & Sessions */}
                {sessionsList.length > 0 && (
                  <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F14] p-3 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                      <Laptop className="w-3.5 h-3.5 text-[#B8862D] dark:text-[#D4A853]" />
                      <span>{t.activeDevicesTitle}</span>
                    </div>
                    <div className="space-y-2 max-h-36 overflow-y-auto">
                      {sessionsList.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-2 text-[11px] border-b border-slate-200/60 dark:border-white/5 pb-1.5 last:border-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-slate-800 dark:text-zinc-200 truncate">
                              {s.device}{' '}
                              {s.isCurrent && (
                                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                  · {t.currentDeviceLabel}
                                </span>
                              )}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono truncate">
                              {s.ip} · {new Date(s.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          {!s.isCurrent && (
                            <button
                              type="button"
                              disabled={secBusy}
                              onClick={() => handleRevokeSession(s.id)}
                              className="shrink-0 px-2 py-1 rounded border border-red-200 dark:border-red-500/25 text-[10px] font-medium text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/10"
                            >
                              {t.revokeBtn}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recent Security Activity Feed */}
                {auditEvents.length > 0 && (
                  <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F14] p-3 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                      <Activity className="w-3.5 h-3.5 text-[#B8862D] dark:text-[#D4A853]" />
                      <span>{t.recentActivityTitle}</span>
                    </div>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {auditEvents.map((ev, idx) => (
                        <div
                          key={`${ev.ts}-${idx}`}
                          className="flex items-center justify-between gap-2 text-[10px] text-slate-600 dark:text-zinc-400 border-b border-slate-200/60 dark:border-white/5 pb-1 last:border-0 last:pb-0"
                        >
                          <span className="font-mono font-medium text-slate-800 dark:text-zinc-200 truncate">
                            {ev.event}
                          </span>
                          <span className="shrink-0 text-slate-400 dark:text-zinc-500">
                            {ev.ip} · {new Date(ev.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F14] p-3">
                <p className="text-[11px] text-slate-600 dark:text-zinc-400 leading-relaxed">
                  {t.signInToSecureMsg}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenLogin();
                  }}
                  className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-800 dark:text-white hover:border-[#B8862D] dark:hover:border-[#D4A853] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{t.signIn}</span>
                </button>
              </div>
            )}
              </div>
            </div>
          </div>

          {/* Visitor & User Suggestions Section */}
          <div className="pt-4 border-t border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => setIsSuggestionsOpen((v) => !v)}
              aria-expanded={isSuggestionsOpen}
              aria-controls="settings-suggestions-panel"
              className={`bayan-squash-press group w-full flex items-center justify-between gap-2 px-3 py-2.5 text-start rounded-xl border ${
                isSuggestionsOpen
                  ? 'border-[#C9963B]/75 dark:border-[#D4A853]/75 bg-white dark:bg-[#14171F] shadow-sm'
                  : 'border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F14] hover:border-slate-300 dark:hover:border-white/30'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <MessageSquarePlus
                  className="w-3.5 h-3.5 text-[#B8862D] dark:text-[#D4A853] shrink-0"
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200 truncate">
                  {t.suggestionsTitle}
                </span>
              </div>
              <span className="bayan-arrow-bob inline-flex items-center justify-center shrink-0">
                <ChevronDown
                  className={`w-4 h-4 transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    isSuggestionsOpen
                      ? 'rotate-180 text-[#C9963B] dark:text-[#D4A853]'
                      : 'rotate-0 text-slate-500 dark:text-zinc-400 group-hover:text-slate-700 dark:group-hover:text-zinc-200'
                  }`}
                  aria-hidden="true"
                />
              </span>
            </button>

            <div
              id="settings-suggestions-panel"
              aria-hidden={!isSuggestionsOpen}
              className={`grid transition-[grid-template-rows,opacity,margin] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isSuggestionsOpen
                  ? 'grid-rows-[1fr] opacity-100 mt-3'
                  : 'grid-rows-[0fr] opacity-0 mt-0 pointer-events-none'
              }`}
            >
              <div
                className={`overflow-hidden transition-[transform,visibility] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  isSuggestionsOpen ? 'translate-y-0 visible' : '-translate-y-2 invisible'
                }`}
              >
                <form
                  ref={sugFormRef}
                  noValidate
                  onSubmit={handleSuggestionSubmit}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F14] p-3 space-y-3"
                >
                  <p className="text-[11px] text-slate-600 dark:text-zinc-400 leading-relaxed">
                    {t.suggestionsHint}
                  </p>

                  {sugError && (
                    <div
                      role="alert"
                      className="p-2.5 rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 text-[11px] text-red-700 dark:text-red-200 flex items-start gap-2"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{sugError}</span>
                    </div>
                  )}

                  {sugSuccess && (
                    <div className="space-y-2">
                      <PeakEndWinBadge title={sugSuccess} />
                      {sugMailtoUrl && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <a
                            href={sugMailtoUrl}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#C9963B]/15 border border-[#C9963B]/40 text-[11px] font-semibold text-[#8C6114] dark:text-[#D4A853] hover:bg-[#C9963B]/25 transition-colors"
                          >
                            <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{getUnloadedVersesCopy(language).openEmailApp}</span>
                          </a>
                          <button
                            type="button"
                            onClick={handleCopySuggestionDraft}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-[11px] font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                          >
                            {sugCopied ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            )}
                            <span>
                              {sugCopied
                                ? getUnloadedVersesCopy(language).copied
                                : getUnloadedVersesCopy(language).copyMessage}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                      {t.suggestionCategoryLabel}
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'feature', label: t.suggestionCatFeature },
                          { id: 'reciter', label: t.suggestionCatReciter },
                          { id: 'design', label: t.suggestionCatDesign },
                          { id: 'bug', label: t.suggestionCatBug },
                        ] as const
                      ).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSugCategory(cat.id)}
                          className={`py-1.5 px-2.5 rounded-lg text-[11px] font-medium border transition-colors ${
                            sugCategory === cat.id
                              ? 'border-[#C9963B] dark:border-[#D4A853] bg-[#C9963B]/15 text-slate-900 dark:text-white'
                              : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#181C26] text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="settings-suggestion-msg"
                        className="text-[11px] font-medium text-slate-600 dark:text-zinc-300"
                      >
                        {t.suggestionMessageLabel}
                      </label>
                      <span className="text-[10px] font-mono-tabular text-slate-400 dark:text-zinc-500">
                        {sugMessage.length}/1000
                      </span>
                    </div>
                    <textarea
                      id="settings-suggestion-msg"
                      rows={3}
                      maxLength={1000}
                      value={sugMessage}
                      onChange={(e) => {
                        setSugMessage(e.target.value);
                        if (sugError) setSugError(null);
                        if (sugSuccess) setSugSuccess(null);
                      }}
                      placeholder={t.suggestionMessagePlaceholder}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 outline-none focus:ring-1 focus:ring-[#C9963B] resize-y min-h-[76px]"
                    />
                  </div>

                  {!currentUser && (
                    <div>
                      <label
                        htmlFor="settings-suggestion-contact"
                        className="block text-[11px] font-medium text-slate-600 dark:text-zinc-300 mb-1"
                      >
                        {t.suggestionContactLabel}
                      </label>
                      <input
                        id="settings-suggestion-contact"
                        type="text"
                        maxLength={120}
                        value={sugContact}
                        onChange={(e) => setSugContact(e.target.value)}
                        placeholder={t.suggestionContactPlaceholder}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#181C26] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 outline-none focus:ring-1 focus:ring-[#C9963B]"
                      />
                    </div>
                  )}

                  <label
                    htmlFor="settings-suggestion-consent"
                    className="flex items-start gap-2 text-[11px] text-slate-700 dark:text-zinc-300 leading-relaxed cursor-pointer"
                  >
                    <input
                      id="settings-suggestion-consent"
                      type="checkbox"
                      checked={sugConsent}
                      onChange={(e) => {
                        setSugConsent(e.target.checked);
                        if (sugError) setSugError(null);
                      }}
                      className="mt-0.5 w-3.5 h-3.5 rounded border-slate-300 dark:border-white/25 accent-[#C9963B] shrink-0"
                    />
                    <span>
                      {t.suggestionConsentLabel}{' '}
                      {onOpenPrivacy && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenPrivacy();
                          }}
                          className="font-semibold text-[#8C6114] dark:text-[#D4A853] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] rounded"
                        >
                          ({t.legalPrivacy})
                        </button>
                      )}
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={sugBusy}
                    className="bayan-cta-anticipation w-full py-2.5 px-3 rounded-lg bg-[#C9963B] dark:bg-[#D4A853] text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] disabled:opacity-50 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{sugBusy ? t.submittingSuggestionBtn : t.submitSuggestionBtn}</span>
                  </button>

                  <p className="text-[10px] text-center text-slate-500 dark:text-zinc-400">
                    Direct email:{' '}
                    <a
                      href={`mailto:${SUGGESTIONS_EMAIL}?subject=${encodeURIComponent('[BayanFrames Suggestion]')}`}
                      className="font-medium text-[#8C6114] dark:text-[#D4A853] hover:underline"
                    >
                      {SUGGESTIONS_EMAIL}
                    </a>
                  </p>

                  {sentSuggestions.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/80 dark:border-white/10 space-y-2">
                      <p className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                        {isSuggestionsOwner ? t.ownerInboxTitle : t.sentSuggestionsTitle}
                      </p>
                      <div className="space-y-1.5 max-h-44 overflow-y-auto">
                        {sentSuggestions.map((item) => {
                          const catLabel =
                            item.category === 'reciter'
                              ? t.suggestionCatReciter
                              : item.category === 'design'
                              ? t.suggestionCatDesign
                              : item.category === 'bug'
                              ? t.suggestionCatBug
                              : t.suggestionCatFeature;
                          const wasEmailed = item.deliveredVia?.includes('email');
                          return (
                            <div
                              key={item.id}
                              className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#181C26] p-2.5 space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2 text-[10px]">
                                <span className="font-semibold text-[#B8862D] dark:text-[#D4A853]">
                                  {catLabel}
                                </span>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                    {wasEmailed ? t.deliveredEmailBadge : t.savedInboxBadge}
                                  </span>
                                  {currentUser && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSuggestion(item.id)}
                                      aria-label={t.deleteSuggestionBtn}
                                      className="bayan-squash-press p-1.5 -m-1 rounded text-slate-400 hover:text-red-500 dark:text-zinc-500 dark:hover:text-red-400"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              <p className="text-[11px] text-slate-800 dark:text-zinc-200 leading-snug break-words">
                                {item.message}
                              </p>
                              <p className="text-[10px] text-slate-400 dark:text-zinc-500 truncate">
                                {item.contact ? `${item.contact} · ` : ''}
                                {new Date(item.createdAt).toLocaleString([], {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
