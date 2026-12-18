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

export type PWAInstallButtonVariant = 'compact' | 'panel' | 'menu';

interface PWAInstallButtonProps {
  variant?: PWAInstallButtonVariant;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'panel',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, isMacSafari, isAndroid, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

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
        onClick={() => setGuideOpen(false)}
        className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14171F] p-6 text-slate-900 dark:text-zinc-100 shadow-2xl space-y-5"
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
                  Add BayanFrames Shortcut
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Launch BayanFrames straight from your home screen or desktop.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              aria-label="Close"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {isIOS ? (
            <ol className="space-y-3 text-sm text-slate-700 dark:text-zinc-300">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#C9963B]/15 dark:bg-[#D4A853]/15 text-[#B8862D] dark:text-[#D4A853] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span className="leading-relaxed">
                  Tap the{' '}
                  <Share className="w-3.5 h-3.5 inline-block mx-0.5 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />{' '}
                  <strong className="font-semibold text-slate-900 dark:text-white">Share</strong>{' '}
                  button in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#C9963B]/15 dark:bg-[#D4A853]/15 text-[#B8862D] dark:text-[#D4A853] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span className="leading-relaxed">
                  Scroll down and tap{' '}
                  <PlusSquare className="w-3.5 h-3.5 inline-block mx-0.5 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />{' '}
                  <strong className="font-semibold text-slate-900 dark:text-white">
                    Add to Home Screen
                  </strong>
                  .
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#C9963B]/15 dark:bg-[#D4A853]/15 text-[#B8862D] dark:text-[#D4A853] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span className="leading-relaxed">
                  Tap <strong className="font-semibold text-slate-900 dark:text-white">Add</strong>{' '}
                  to place the shortcut on your home screen.
                </span>
              </li>
            </ol>
          ) : isMacSafari ? (
            <ol className="space-y-3 text-sm text-slate-700 dark:text-zinc-300">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#C9963B]/15 dark:bg-[#D4A853]/15 text-[#B8862D] dark:text-[#D4A853] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span className="leading-relaxed">
                  In Safari&apos;s menu bar, click{' '}
                  <strong className="font-semibold text-slate-900 dark:text-white">File</strong> or
                  the{' '}
                  <Share className="w-3.5 h-3.5 inline-block mx-0.5 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />{' '}
                  <strong className="font-semibold text-slate-900 dark:text-white">Share</strong>{' '}
                  button.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#C9963B]/15 dark:bg-[#D4A853]/15 text-[#B8862D] dark:text-[#D4A853] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span className="leading-relaxed">
                  Choose{' '}
                  <strong className="font-semibold text-slate-900 dark:text-white">
                    Add to Dock
                  </strong>{' '}
                  and confirm.
                </span>
              </li>
            </ol>
          ) : isAndroid ? (
            <ol className="space-y-3 text-sm text-slate-700 dark:text-zinc-300">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#C9963B]/15 dark:bg-[#D4A853]/15 text-[#B8862D] dark:text-[#D4A853] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span className="leading-relaxed">
                  Tap your browser&apos;s{' '}
                  <MoreVertical className="w-3.5 h-3.5 inline-block mx-0.5 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />{' '}
                  menu button in the top corner.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#C9963B]/15 dark:bg-[#D4A853]/15 text-[#B8862D] dark:text-[#D4A853] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span className="leading-relaxed">
                  Select{' '}
                  <strong className="font-semibold text-slate-900 dark:text-white">
                    Install app
                  </strong>{' '}
                  or{' '}
                  <strong className="font-semibold text-slate-900 dark:text-white">
                    Add to Home screen
                  </strong>
                  .
                </span>
              </li>
            </ol>
          ) : (
            <div className="space-y-3 text-sm text-slate-700 dark:text-zinc-300">
              <p className="leading-relaxed">
                Open your browser&apos;s{' '}
                <MoreVertical className="w-3.5 h-3.5 inline-block mx-0.5 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />{' '}
                menu (or click the install icon in the address bar) and choose one of these:
              </p>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-zinc-300">
                <li className="flex items-start gap-2.5">
                  <MonitorDown className="w-4 h-4 text-[#B8862D] dark:text-[#D4A853] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold text-slate-900 dark:text-white">
                      Chrome / Edge:
                    </strong>{' '}
                    Click the install icon in the address bar, or open{' '}
                    <em>Save and share → Create shortcut</em>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Smartphone className="w-4 h-4 text-[#B8862D] dark:text-[#D4A853] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold text-slate-900 dark:text-white">
                      Safari (Mac / iOS):
                    </strong>{' '}
                    Choose <em>File → Add to Dock</em> on Mac, or <em>Share → Add to Home Screen</em> on iPhone/iPad.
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
              Got it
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
          aria-label={isInstallable ? 'Install App' : 'Create Shortcut'}
          title={isInstallable ? 'Install BayanFrames' : 'Add shortcut to your device'}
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
          <span>{isInstallable ? 'Install App' : 'Add Shortcut'}</span>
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
              {isInstallable ? 'Install BayanFrames App' : 'Add Browser Shortcut'}
            </span>
            <span className="block text-[11px] text-slate-500 dark:text-zinc-400 truncate">
              {isInstallable
                ? 'One-tap access from your desktop or home screen'
                : isIOS
                ? 'Tap Share, then Add to Home Screen'
                : 'Pin to your desktop, dock, or home screen'}
            </span>
          </div>
        </div>
        <span className="text-[11px] font-semibold text-[#B8862D] dark:text-[#D4A853] shrink-0">
          {isInstallable ? 'Install' : 'How'}
        </span>
      </button>
      {renderGuideModal()}
    </>
  );
};
