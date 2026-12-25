import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  MonitorDown,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { AppLanguage, isRtlLanguage } from '../data/i18n';
import { getPWACopy } from '../data/pwaI18n';

export type PWAInstallButtonVariant = 'compact' | 'panel' | 'menu';

interface PWAInstallButtonProps {
  variant?: PWAInstallButtonVariant;
  className?: string;
  language?: AppLanguage;
}

const TOKEN_RE = /(\{share\}|\{plus\}|\{menu\}|\[[^\]]+\])/g;

function renderStepText(template: string): React.ReactNode {
  const parts = template.split(TOKEN_RE);
  return parts.map((part, idx) => {
    if (part === '{share}') {
      return (
        <Share
          key={idx}
          className="w-3.5 h-3.5 inline-block mx-0.5 text-[#B8862D] dark:text-[#D4A853]"
          aria-hidden="true"
        />
      );
    }
    if (part === '{plus}') {
      return (
        <PlusSquare
          key={idx}
          className="w-3.5 h-3.5 inline-block mx-0.5 text-[#B8862D] dark:text-[#D4A853]"
          aria-hidden="true"
        />
      );
    }
    if (part === '{menu}') {
      return (
        <MoreVertical
          key={idx}
          className="w-3.5 h-3.5 inline-block mx-0.5 text-[#B8862D] dark:text-[#D4A853]"
          aria-hidden="true"
        />
      );
    }
    if (part.startsWith('[') && part.endsWith(']')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(1, -1)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'panel',
  className = '',
  language,
}) => {
  const { isInstallable, isInstalled, isIOS, isMacSafari, isAndroid, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  const resolvedLanguage =
    language ||
    ((typeof document !== 'undefined' ? document.documentElement.lang : 'ar') as AppLanguage);
  const c = getPWACopy(resolvedLanguage);
  const isRtl = isRtlLanguage(resolvedLanguage);

  useEffect(() => {
    if (!guideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setGuideOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guideOpen]);

  // Never show install / shortcut actions once already running in standalone mode
  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        setGuideOpen(true);
      }
      return;
    }
    setGuideOpen(true);
  };

  const renderGuideModal = () => {
    if (!guideOpen || typeof document === 'undefined') return null;

    return createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-shortcut-title"
        dir={isRtl ? 'rtl' : 'ltr'}
        onClick={() => setGuideOpen(false)}
        className="bayan-backdrop-in fixed inset-0 z-[140] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bayan-modal-pop w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14171F] p-6 text-slate-900 dark:text-zinc-100 shadow-2xl space-y-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/pwa-192x192.png"
                alt="BayanFrames"
                className="w-11 h-11 rounded-xl shrink-0"
              />
              <div className="min-w-0">
                <h2
                  id="pwa-shortcut-title"
                  className="text-base font-semibold text-slate-900 dark:text-white leading-tight"
                >
                  {c.modalTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  {c.modalSubtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              aria-label={c.closeAria}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {isIOS ? (
            <ol className="space-y-3 text-sm text-slate-700 dark:text-zinc-300">
              {[c.iosStep1, c.iosStep2, c.iosStep3].map((step, index) => (
                <li key={index} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#C9963B]/15 dark:bg-[#D4A853]/15 text-[#B8862D] dark:text-[#D4A853] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    {index + 1}
                  </span>
                  <span className="leading-relaxed">{renderStepText(step)}</span>
                </li>
              ))}
            </ol>
          ) : isMacSafari ? (
            <ol className="space-y-3 text-sm text-slate-700 dark:text-zinc-300">
              {[c.macStep1, c.macStep2].map((step, index) => (
                <li key={index} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#C9963B]/15 dark:bg-[#D4A853]/15 text-[#B8862D] dark:text-[#D4A853] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    {index + 1}
                  </span>
                  <span className="leading-relaxed">{renderStepText(step)}</span>
                </li>
              ))}
            </ol>
          ) : isAndroid ? (
            <ol className="space-y-3 text-sm text-slate-700 dark:text-zinc-300">
              {[c.androidStep1, c.androidStep2].map((step, index) => (
                <li key={index} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#C9963B]/15 dark:bg-[#D4A853]/15 text-[#B8862D] dark:text-[#D4A853] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    {index + 1}
                  </span>
                  <span className="leading-relaxed">{renderStepText(step)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <div className="space-y-3 text-sm text-slate-700 dark:text-zinc-300">
              <p className="leading-relaxed">{renderStepText(c.desktopIntro)}</p>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-zinc-300">
                <li className="flex items-start gap-2.5">
                  <MonitorDown
                    className="w-4 h-4 text-[#B8862D] dark:text-[#D4A853] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-semibold text-slate-900 dark:text-white">
                      {c.desktopChromeTitle}
                    </strong>{' '}
                    {c.desktopChromeBody}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Smartphone
                    className="w-4 h-4 text-[#B8862D] dark:text-[#D4A853] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-semibold text-slate-900 dark:text-white">
                      {c.desktopSafariTitle}
                    </strong>{' '}
                    {c.desktopSafariBody}
                  </span>
                </li>
              </ul>
            </div>
          )}

          <div className="pt-1 flex justify-end">
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
            >
              {c.gotIt}
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  if (variant === 'compact') {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          aria-label={isInstallable ? c.compactInstallAria : c.compactShortcutAria}
          title={isInstallable ? c.compactInstallTitle : c.compactShortcutTitle}
          className={`bayan-squash-press rounded-lg border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] hover:bg-slate-100 dark:hover:bg-white/5 items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] ${className || 'flex w-8 h-8 sm:w-10 sm:h-10'}`}
        >
          <MonitorDown className="w-4 h-4" aria-hidden="true" />
        </button>
        {renderGuideModal()}
      </>
    );
  }

  if (variant === 'menu') {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          className={`bayan-squash-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#C9963B]/40 dark:border-[#D4A853]/40 bg-[#C9963B]/10 dark:bg-[#D4A853]/10 text-[#9A6B19] dark:text-[#E0B96B] hover:bg-[#C9963B]/20 dark:hover:bg-[#D4A853]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] ${className}`}
        >
          <MonitorDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{isInstallable ? c.menuInstall : c.menuShortcut}</span>
        </button>
        {renderGuideModal()}
      </>
    );
  }

  // 'panel' variant for SettingsDrawer
  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`bayan-squash-press w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F14] hover:border-[#B8862D] dark:hover:border-[#D4A853] text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] ${className}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#C9963B]/15 dark:bg-[#D4A853]/15 text-[#B8862D] dark:text-[#D4A853] flex items-center justify-center shrink-0">
            <MonitorDown className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="block text-xs font-semibold text-slate-900 dark:text-white truncate">
              {isInstallable ? c.panelInstallTitle : c.panelShortcutTitle}
            </span>
            <span className="block text-[11px] text-slate-500 dark:text-zinc-400 truncate">
              {isInstallable
                ? c.panelInstallDesc
                : isIOS
                  ? c.panelShortcutDescIOS
                  : c.panelShortcutDescOther}
            </span>
          </div>
        </div>
        <span className="text-[11px] font-semibold text-[#B8862D] dark:text-[#D4A853] shrink-0">
          {isInstallable ? c.panelInstallAction : c.panelShortcutAction}
        </span>
      </button>
      {renderGuideModal()}
    </>
  );
};
