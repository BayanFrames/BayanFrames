import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Cookie,
  FileText,
  Moon,
  Scale,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { AppLanguage, AppTheme, getTranslations, isRtlLanguage } from '../data/i18n';
import { getLegalCopy, LegalTabId } from '../data/legalI18n';
import { AnimatedBrandLockup } from './BrandLogo';
import { LanguagePicker } from './LanguagePicker';

export type { LegalTabId };

interface LegalPageProps {
  activeTab: LegalTabId;
  onChangeTab: (tab: LegalTabId) => void;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  onGoBack: () => void;
  onOpenCookiePrefs?: () => void;
  enteredViaCurtain?: boolean;
}

export const LegalPage: React.FC<LegalPageProps> = ({
  activeTab,
  onChangeTab,
  language,
  onChangeLanguage,
  theme,
  onChangeTheme,
  onGoBack,
  onOpenCookiePrefs,
  enteredViaCurtain = false,
}) => {
  const c = getLegalCopy(language);
  const t = getTranslations(language);
  const isRtl = isRtlLanguage(language);
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-screen w-full overflow-x-clip bg-[#F4F5F7] dark:bg-[#0D0F14] text-slate-900 dark:text-zinc-100 flex flex-col"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[120] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#C9963B] focus:text-[#0D0F14] focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        {t.skipToContent}
      </a>

      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#0D0F14]/95 backdrop-blur-md">
        <div className="max-w-[1000px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onGoBack}
              aria-label={c.backLabel}
              className="bayan-squash-press w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-slate-200 dark:border-white/15 flex items-center justify-center text-slate-700 dark:text-zinc-200 hover:border-[#8C6114] dark:hover:border-[#D4A853] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
            >
              <BackArrow className="w-4 h-4" aria-hidden="true" />
            </button>
            <AnimatedBrandLockup
              brandName={t.brandName}
              enteredViaCurtain={enteredViaCurtain}
              logoClassName="w-7 h-7 sm:w-8 sm:h-8"
              textClassName="text-sm min-[380px]:text-base sm:text-lg font-semibold tracking-tight text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguagePicker
              value={language}
              onChange={onChangeLanguage}
              ariaLabel={t.languageLabel}
              variant="compact"
              compactCodeOnSmall
              align="end"
            />
            <button
              type="button"
              onClick={() => onChangeTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? t.themeLight : t.themeDark}
              className="bayan-squash-press w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-[#F4F5F7] dark:bg-[#14171F] text-slate-700 dark:text-zinc-200 hover:border-[#8C6114] dark:hover:border-[#D4A853] flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1 max-w-[1000px] w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#8C6114] dark:text-[#D4A853]">
            {c.lastUpdated}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {c.pageTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-zinc-300 max-w-2xl leading-relaxed">
            {c.pageSubtitle}
          </p>
        </div>

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label={c.pageTitle}
          className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-white/10 pb-4"
        >
          {(
            [
              { id: 'privacy', label: c.tabs.privacy, icon: ShieldCheck },
              { id: 'terms', label: c.tabs.terms, icon: FileText },
              { id: 'cookies', label: c.tabs.cookies, icon: Cookie },
              { id: 'refund', label: c.tabs.refund, icon: Scale },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const selected = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onChangeTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] ${
                  selected
                    ? 'bg-[#C9963B] dark:bg-[#D4A853] text-[#0D0F14] border-[#C9963B] dark:border-[#D4A853] shadow-sm'
                    : 'bg-white dark:bg-[#14171F] text-slate-700 dark:text-zinc-200 border-slate-200 dark:border-white/15 hover:border-[#8C6114] dark:hover:border-[#D4A853]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Policy Body */}
        <div role="tabpanel" className="space-y-5">
          {c.sections[activeTab].map((section) => (
            <section
              key={section.title}
              className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151D] p-6 space-y-3 shadow-sm"
            >
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {section.title}
              </h2>
              {section.body.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-sm text-slate-700 dark:text-zinc-300 leading-relaxed"
                >
                  {paragraph}
                </p>
              ))}
              {section.bullets && (
                <ul className="space-y-2 pt-1 list-disc ps-5 text-sm text-slate-700 dark:text-zinc-300">
                  {section.bullets.map((bullet, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {bullet}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {activeTab === 'cookies' && onOpenCookiePrefs && (
            <div>
              <button
                type="button"
                onClick={onOpenCookiePrefs}
                className="bayan-squash-press inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C9963B] dark:bg-[#D4A853] text-[#0D0F14] text-xs font-semibold hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
              >
                <Cookie className="w-4 h-4" aria-hidden="true" />
                <span>{c.cookieResetBtn}</span>
              </button>
            </div>
          )}
        </div>

        {/* Operator & Contact Details Card */}
        <section className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151D] p-6 space-y-2.5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {c.operatorHeading}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
            {c.operatorText}
          </p>
        </section>
      </main>
    </div>
  );
};
