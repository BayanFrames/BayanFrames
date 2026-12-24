import React from 'react';
import { Download } from 'lucide-react';
import { AppSection } from '../../types';
import { AppLanguage, Translations } from '../data/i18n';
import { AuthUser } from '../services/authClient';
import { AnimatedBrandLockup } from './BrandLogo';
import { UserNavControls } from './UserNavControls';
import { AnimatedBurgerIcon } from './AnimatedBurgerIcon';
import { PWAInstallButton } from './PWAInstallButton';

interface StudioHeaderProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onGoHome?: () => void;
  onQuickExport: () => void;
  onOpenSettings: () => void;
  onOpenLogin: () => void;
  onSignOut: () => void;
  currentUser: AuthUser | null;
  isGuestMode?: boolean;
  isExporting: boolean;
  isSettingsOpen?: boolean;
  resultCount?: number;
  enteredViaCurtain?: boolean;
  language?: AppLanguage;
  t: Translations;
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  activeSection,
  onNavigate,
  onGoHome,
  onQuickExport,
  onOpenSettings,
  onOpenLogin,
  onSignOut,
  currentUser,
  isGuestMode = false,
  isExporting,
  isSettingsOpen = false,
  resultCount = 0,
  enteredViaCurtain = false,
  language,
  t,
}) => {
  const navItems: { id: AppSection; label: string }[] = [
    { id: 'studio', label: t.navStudio },
    { id: 'quran', label: t.navQuran },
    { id: 'templates', label: t.navTemplates },
    {
      id: 'export',
      label: resultCount > 0 ? `${t.navExport} (${resultCount})` : t.navExport,
    },
  ];

  return (
    <header className="h-16 shrink-0 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D0F14] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 xl:gap-6">
      {/* Zone 1: Logo appears first, then brand name slides out from behind the logo */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={() => (onGoHome ? onGoHome() : onNavigate('studio'))}
          aria-label={t.brandName}
          className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] rounded"
        >
          <AnimatedBrandLockup
            brandName={t.brandName}
            enteredViaCurtain={enteredViaCurtain}
            logoClassName="w-7 h-7 sm:w-8 sm:h-8"
            textClassName="text-sm min-[380px]:text-base sm:text-lg font-semibold tracking-tight text-slate-900 dark:text-white"
          />
        </button>
      </div>

      {/* Zone 2: 4 concise single-line navigation links */}
      <nav aria-label="Primary" className="hidden lg:flex items-center gap-4 xl:gap-6 min-w-0 bayan-header-controls-enter">
        {navItems.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`bayan-squash-press relative py-5 text-[13px] xl:text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] ${
                active
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {item.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="bayan-pill-stretch absolute inset-x-0 bottom-0 h-0.5 bg-[#B8862D] dark:bg-[#D4A853]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Auth controls + primary Export CTA */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0 bayan-header-controls-enter">
        <UserNavControls
          currentUser={currentUser}
          isGuestMode={isGuestMode}
          onOpenLogin={onOpenLogin}
          onSignOut={onSignOut}
          t={t}
        />

        <button
          type="button"
          onClick={onQuickExport}
          disabled={isExporting}
          className="bayan-cta-anticipation inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs font-semibold bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0D0F14]"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-[110px] sm:max-w-none">
            {isExporting
              ? t.rendering
              : resultCount > 0
              ? `${t.exportVideo} (${resultCount})`
              : t.exportVideo}
          </span>
        </button>

        <PWAInstallButton variant="compact" language={language} className="hidden sm:flex w-10 h-10" />

        <button
          type="button"
          onClick={onOpenSettings}
          aria-expanded={isSettingsOpen}
          aria-label={t.settings}
          className="bayan-squash-press w-8 h-8 sm:w-10 sm:h-10 rounded-lg border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/5 flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
        >
          <AnimatedBurgerIcon open={isSettingsOpen} />
        </button>
      </div>
    </header>
  );
};
