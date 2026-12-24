import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowLeft, Moon, Sun, ShieldCheck, Share2, Check, Globe } from 'lucide-react';
import { AppSection, StudioPreset } from '../../types';
import { AppLanguage, AppTheme, getTranslations, isRtlLanguage } from '../data/i18n';
import { getHomeCopy } from '../data/homeI18n';
import { INCLUDED_PHOTOS, INCLUDED_VIDEOS, STUDIO_PRESETS } from '../data/backgrounds';
import { AuthUser } from '../services/authClient';
import { AnimatedBrandLockup, BrandLogo } from './BrandLogo';
import { TiltSurface } from './MotionPrimitives';
import { LoadedImage, LoadingMediaOverlay } from './MediaThumbLoader';
import { UserNavControls } from './UserNavControls';
import { LanguagePicker } from './LanguagePicker';
import { AnimatedBurgerIcon } from './AnimatedBurgerIcon';
import { PWAInstallButton } from './PWAInstallButton';
import { DailyAyahCard } from './DailyAyahCard';

interface HomePageProps {
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  currentUser: AuthUser | null;
  isGuestMode?: boolean;
  enteredViaCurtain?: boolean;
  onEnterStudio: (section?: AppSection) => void;
  onApplyPresetAndEnter: (preset: StudioPreset) => void;
  onOpenLogin: () => void;
  onSignOut?: () => void;
  onOpenLegal?: (tab: 'privacy' | 'terms' | 'cookies' | 'refund') => void;
  onOpenCookiePrefs?: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  language,
  onChangeLanguage,
  theme,
  onChangeTheme,
  currentUser,
  isGuestMode = false,
  enteredViaCurtain = false,
  onEnterStudio,
  onApplyPresetAndEnter,
  onOpenLogin,
  onSignOut,
  onOpenLegal,
  onOpenCookiePrefs,
}) => {
  const c = getHomeCopy(language);
  const t = getTranslations(language);
  const isRtl = isRtlLanguage(language);
  const DirectionArrow = isRtl ? ArrowLeft : ArrowRight;
  const [heroVideoLoading, setHeroVideoLoading] = useState(false);
  const [shouldMountHeroVideo, setShouldMountHeroVideo] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const shareTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const conn =
      typeof navigator !== 'undefined'
        ? (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
        : undefined;
    if (!prefersReduced && !conn?.saveData) {
      setShouldMountHeroVideo(true);
      setHeroVideoLoading(true);
    }
    return () => {
      if (shareTimerRef.current) {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!shouldMountHeroVideo) return;
    const videoEl = heroVideoRef.current;
    if (!videoEl) return;

    if (videoEl.readyState >= 2) {
      setHeroVideoLoading(false);
    }

    let isInView = true;
    const syncPlayback = () => {
      if (!videoEl) return;
      if (isInView && document.visibilityState === 'visible') {
        videoEl.play().catch(() => {});
      } else {
        videoEl.pause();
      }
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isInView = Boolean(entries[0]?.isIntersecting);
              syncPlayback();
            },
            { threshold: 0.1 }
          )
        : null;

    observer?.observe(videoEl);
    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', syncPlayback);
    };
  }, [shouldMountHeroVideo]);

  const handleShareWorldwide = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `${t.brandName} — ${c.footerNote}`,
          text: c.shareWorldwideText,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // fall through to clipboard copy if share sheet dismissed/unsupported
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShareLink(true);
        if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current);
        shareTimerRef.current = window.setTimeout(() => setCopiedShareLink(false), 2200);
      }
    } catch {
      // ignore clipboard restrictions
    }
  };

  const featuredPresets = STUDIO_PRESETS.slice(0, 3);
  const heroPhotoFallback = INCLUDED_PHOTOS.find((p) => p.id === 'islamic-arch') || INCLUDED_PHOTOS[0];
  const heroVideo = INCLUDED_VIDEOS.find((v) => v.id === 'milky_way') || INCLUDED_VIDEOS[0];
  const galleryPhotos = INCLUDED_PHOTOS.slice(0, 4);

  const resolvePresetCover = (preset: StudioPreset): string => {
    if (preset.background.kind === 'photo' && preset.background.photoId) {
      const match = INCLUDED_PHOTOS.find((p) => p.id === preset.background.photoId);
      if (match) return match.src;
    }
    if (preset.background.kind === 'video' && preset.background.videoId) {
      const match = INCLUDED_VIDEOS.find((v) => v.id === preset.background.videoId);
      if (match?.poster) return match.poster;
    }
    return heroPhotoFallback.src;
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-screen w-full overflow-x-clip bg-[#F4F5F7] dark:bg-[#0D0F14] text-slate-900 dark:text-zinc-100 flex flex-col"
    >
      <a
        href="#top"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[120] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#C9963B] focus:text-[#0D0F14] focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        {t.skipToContent}
      </a>
      {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (4 nav links) — Zone 3 (1 primary CTA) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-white/10 bg-[#F4F5F7]/90 dark:bg-[#0D0F14]/90 backdrop-blur-md">
        <div className="max-w-[1200px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 xl:gap-6">
          <a
            href="#top"
            className="inline-flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] rounded"
          >
            <AnimatedBrandLockup
              brandName={t.brandName}
              enteredViaCurtain={enteredViaCurtain}
              logoClassName="w-7 h-7 sm:w-8 sm:h-8"
              textClassName="text-sm min-[380px]:text-base sm:text-lg font-semibold tracking-tight text-slate-900 dark:text-white"
            />
          </a>

          <nav aria-label="Home Navigation" className="hidden xl:flex items-center gap-6 min-w-0">
            <a
              href="#capabilities"
              className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 hover:underline underline-offset-4"
            >
              {c.navCapabilities}
            </a>
            <a
              href="#templates"
              className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 hover:underline underline-offset-4"
            >
              {c.navTemplates}
            </a>
            <a
              href="#library"
              className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 hover:underline underline-offset-4"
            >
              {c.navLibrary}
            </a>
            <a
              href="#security"
              className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 hover:underline underline-offset-4"
            >
              {c.navSecurity}
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 min-w-0">
            <div className="hidden sm:block">
              <LanguagePicker
                value={language}
                onChange={onChangeLanguage}
                ariaLabel={t.languageLabel}
                variant="compact"
                compactCodeOnSmall
                align="end"
              />
            </div>
            <PWAInstallButton variant="compact" language={language} className="hidden sm:flex w-9 h-9" />
            <UserNavControls
              currentUser={currentUser}
              isGuestMode={isGuestMode}
              onOpenLogin={onOpenLogin}
              onSignOut={onSignOut || (() => {})}
              t={t}
            />
            <button
              type="button"
              onClick={() => onEnterStudio('studio')}
              className="bayan-cta-anticipation inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F5F7] dark:focus-visible:ring-offset-[#0D0F14]"
            >
              <span className="truncate max-w-[120px] sm:max-w-none">{c.enterStudio}</span>
              <DirectionArrow className="w-3.5 h-3.5 sm:w-4 sm:h-4 bayan-cta-arrow shrink-0" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? t.close : 'Menu'}
              className="bayan-squash-press xl:hidden w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-white/70 dark:bg-[#14171F] text-slate-700 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
            >
              <AnimatedBurgerIcon open={mobileMenuOpen} />
            </button>
          </div>
        </div>

        {/* Mobile / Tablet / Compact-Laptop Dropdown Menu (< xl) */}
        {mobileMenuOpen && (
          <div className="bayan-dropdown-down xl:hidden border-t border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141B]/95 backdrop-blur-md">
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 space-y-4">
              <nav aria-label="Mobile Home Navigation" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { href: '#capabilities', label: c.navCapabilities },
                    { href: '#templates', label: c.navTemplates },
                    { href: '#library', label: c.navLibrary },
                    { href: '#security', label: c.navSecurity },
                  ] as const
                ).map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3 py-2 rounded-lg border border-slate-200/80 dark:border-white/10 bg-[#F4F5F7]/70 dark:bg-[#161922] text-xs sm:text-sm font-medium text-slate-700 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] truncate"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/80 dark:border-white/10">
                <div className="sm:hidden">
                  <LanguagePicker
                    value={language}
                    onChange={onChangeLanguage}
                    ariaLabel={t.languageLabel}
                    variant="compact"
                    align="start"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <PWAInstallButton variant="menu" language={language} />
                  <button
                    type="button"
                    onClick={() => onChangeTheme(theme === 'dark' ? 'light' : 'dark')}
                    className="bayan-squash-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-white/10 bg-[#F4F5F7] dark:bg-[#14171F] text-slate-700 dark:text-zinc-200"
                  >
                    {theme === 'dark' ? (
                      <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{theme === 'dark' ? c.themeToggleLight : c.themeToggleDark}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split Section */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-stretch">
            {/* Left Proposition */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-8 sm:gap-10">
              <div className="space-y-5 sm:space-y-6">
                <p className="text-xs font-medium text-slate-500 dark:text-zinc-400 tracking-normal">
                  {c.kicker}
                </p>
                <h1 className="text-[clamp(1.95rem,4.1vw,3.65rem)] font-bold leading-[1.08] tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                  {c.heroTitle}
                </h1>
                <div className="space-y-3.5 max-w-2xl">
                  <p className="text-base sm:text-lg leading-relaxed text-slate-600 dark:text-zinc-300">
                    {c.heroDesc}
                  </p>
                  <p className="bayan-follow-through border-s-2 border-[#C9963B]/75 dark:border-[#D4A853]/75 ps-3.5 text-sm leading-relaxed text-slate-600 dark:text-zinc-300/90">
                    {c.heroSadaqah}
                  </p>
                  <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
                    <Globe
                      className="w-3.5 h-3.5 mt-0.5 text-[#B8862D] dark:text-[#D4A853] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{c.shareWorldwideText}</span>
                  </p>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-4 sm:gap-5">
                  <button
                    type="button"
                    onClick={() => onEnterStudio('studio')}
                    className="bayan-cta-anticipation inline-flex items-center gap-2.5 px-6 py-3 rounded-lg text-sm font-semibold bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
                  >
                    {isRtl ? (
                      <>
                        <span>{c.heroPrimaryCta}</span>
                        <svg
                          viewBox="0 0 24 24"
                          className="w-5 h-5 fill-current bayan-cta-arrow shrink-0"
                          aria-hidden="true"
                        >
                          <path d="M18 6.1Q18 3.5 15.78 4.85L6.22 10.65Q4 12 6.22 13.35L15.78 19.15Q18 20.5 18 17.9Z" />
                        </svg>
                      </>
                    ) : (
                      <>
                        <svg
                          viewBox="0 0 24 24"
                          className="w-5 h-5 fill-current bayan-cta-arrow shrink-0"
                          aria-hidden="true"
                        >
                          <path d="M6 6.1Q6 3.5 8.22 4.85L17.78 10.65Q20 12 17.78 13.35L8.22 19.15Q6 20.5 6 17.9Z" />
                        </svg>
                        <span>{c.heroPrimaryCta}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnterStudio('templates')}
                    className="bayan-squash-press text-sm font-medium text-slate-700 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0 py-2"
                  >
                    {c.heroSecondaryCta}
                  </button>
                </div>
              </div>

              {/* Clean Tabular Specification Strip */}
              <div className="pt-6 sm:pt-8 border-t border-slate-200 dark:border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
                <div>
                  <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white font-mono-tabular tabular-nums">
                    {c.statSurahs}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">{c.statSurahsLabel}</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white font-mono-tabular tabular-nums">
                    {c.statFonts}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">{c.statFontsLabel}</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white font-mono-tabular tabular-nums">
                    {c.statVideos}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">{c.statVideosLabel}</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white font-mono-tabular tabular-nums">
                    {c.statFormats}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">{c.statFormatsLabel}</p>
                </div>
              </div>
            </div>

            {/* Right Dominant Visual Carrier — Authentic Studio Composition Preview */}
            <div className="lg:col-span-5 flex">
              <TiltSurface
                maxTiltDeg={4}
                scaleOnHover={1.012}
                className="flex flex-col w-full max-w-[360px] sm:max-w-[400px] lg:max-w-none mx-auto aspect-[9/14] sm:aspect-[9/13] lg:aspect-auto lg:h-full lg:min-h-[480px] rounded-2xl"
              >
                <div
                  onClick={() => onEnterStudio('studio')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onEnterStudio('studio');
                    }
                  }}
                  aria-label={c.heroPrimaryCta}
                  className="group relative flex-1 flex flex-col w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-[#0D0F14] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
                >
                  <LoadedImage
                    src={heroPhotoFallback.src}
                    alt="BayanFrames Quranic Recitation Backdrop"
                    spinnerSize="sm"
                    wrapperClassName="absolute inset-0 w-full h-full bg-[#0D0F14]"
                    className="w-full h-full object-cover"
                  />
                  {shouldMountHeroVideo && (
                    <video
                      ref={heroVideoRef}
                      src={heroVideo.src}
                      poster={heroVideo.poster || heroPhotoFallback.src}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      onLoadStart={() => setHeroVideoLoading(true)}
                      onWaiting={() => setHeroVideoLoading(true)}
                      onLoadedData={() => setHeroVideoLoading(false)}
                      onCanPlay={() => setHeroVideoLoading(false)}
                      onError={() => setHeroVideoLoading(false)}
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                    />
                  )}
                  <LoadingMediaOverlay
                    visible={shouldMountHeroVideo && heroVideoLoading}
                    tone="backdrop"
                    spinnerSize="sm"
                    className="z-[2]"
                  />
                  <div className="absolute inset-0 z-[3] bg-gradient-to-t from-black/85 via-black/45 to-black/35" />

                  {/* Subtle Corner Frame Brackets */}
                  <div aria-hidden="true" className="absolute inset-5 pointer-events-none z-[4]">
                    <span className="absolute top-0 left-0 w-5 h-5 border-t border-l border-[#D4A853]/70" />
                    <span className="absolute top-0 right-0 w-5 h-5 border-t border-r border-[#D4A853]/70" />
                    <span className="absolute bottom-0 left-0 w-5 h-5 border-b border-l border-[#D4A853]/70" />
                    <span className="absolute bottom-0 right-0 w-5 h-5 border-b border-r border-[#D4A853]/70" />
                  </div>

                  {/* Verse Preview */}
                  <div className="relative z-10 flex-1 p-7 sm:p-10 flex flex-col justify-between text-center">
                    <p className="bayan-follow-through text-xs font-medium text-zinc-300 tracking-wide">
                      {c.previewBadge}
                    </p>

                    <div className="space-y-4 my-auto py-4">
                      <p
                        dir="rtl"
                        className="text-2xl sm:text-3xl leading-[1.9] text-[#F8F5EE] font-arabic-uthmanic"
                      >
                        {c.previewVerseArabic}
                      </p>
                      <p
                        dir={
                          /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u0780-\u07BF]/.test(
                            c.previewVerseTrans
                          )
                            ? 'rtl'
                            : 'ltr'
                        }
                        className="text-sm text-zinc-200 max-w-xs mx-auto leading-relaxed"
                      >
                        {c.previewVerseTrans}
                      </p>
                      <p className="text-xs font-medium text-[#D4A853]">{c.previewVerseRef}</p>
                    </div>

                    <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-2 text-xs text-zinc-300">
                      <span dir="ltr" className="inline-block font-mono-tabular tabular-nums">
                        9:16 · 1080×1920
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[#D4A853] font-medium">
                        <span>{c.enterStudio}</span>
                        <DirectionArrow className="w-3.5 h-3.5 bayan-cta-arrow" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </div>
              </TiltSurface>
            </div>
          </div>
        </section>

        {/* Daily Ayah of the Day */}
        <DailyAyahCard language={language} onLoadIntoStudio={onApplyPresetAndEnter} />

        {/* Capabilities Asymmetric Bento Section */}
        <section
          id="capabilities"
          className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#11141B] py-16 lg:py-20"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-medium text-[#B8862D] dark:text-[#D4A853]">
                {c.capSectionLabel}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                {c.capSectionTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <div className="md:col-span-7 p-7 rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F4F5F7] dark:bg-[#151923] flex flex-col justify-between gap-4">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{c.cap1Title}</h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-zinc-300 max-w-xl">
                  {c.cap1Desc}
                </p>
                <p className="text-xs text-slate-500 dark:text-zinc-400 pt-2">
                  KFGQPC Uthmanic HAFS · Amiri Quran · Scheherazade New · Noto Naskh Arabic
                </p>
              </div>

              <div className="md:col-span-5 p-7 rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F4F5F7] dark:bg-[#151923] flex flex-col justify-between gap-4">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{c.cap2Title}</h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-zinc-300">{c.cap2Desc}</p>
                <p className="text-xs text-slate-500 dark:text-zinc-400 pt-2">
                  Auto-fit Qari Durations · Live M-Key Boundary Snapping
                </p>
              </div>

              <div className="md:col-span-5 p-7 rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F4F5F7] dark:bg-[#151923] flex flex-col justify-between gap-4">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{c.cap3Title}</h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-zinc-300">{c.cap3Desc}</p>
                <p className="text-xs text-slate-500 dark:text-zinc-400 pt-2">
                  {INCLUDED_VIDEOS.length} Real Loop Videos · {INCLUDED_PHOTOS.length} Scenic Photos · 36 Moving Designs · No Music
                </p>
              </div>

              <div className="md:col-span-7 p-7 rounded-2xl border border-slate-200 dark:border-white/10 bg-[#F4F5F7] dark:bg-[#151923] flex flex-col justify-between gap-4">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{c.cap4Title}</h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-zinc-300 max-w-xl">
                  {c.cap4Desc}
                </p>
                <p className="text-xs text-slate-500 dark:text-zinc-400 pt-2">
                  9:16 Vertical · 4:5 Feed · 1:1 Square · 16:9 Widescreen · MP4 / WebM
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Starter Templates Showcase — Clicking any card opens Studio with that template */}
        <section id="templates" className="py-16 lg:py-20 max-w-[1200px] mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-medium text-[#B8862D] dark:text-[#D4A853]">
                {c.templatesSectionLabel}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {c.templatesSectionTitle}
              </h2>
              <p className="text-sm text-slate-600 dark:text-zinc-400">{c.templatesSectionDesc}</p>
            </div>
            <button
              type="button"
              onClick={() => onEnterStudio('templates')}
              className="text-sm font-medium text-[#B8862D] dark:text-[#D4A853] hover:underline underline-offset-4 whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              {c.heroSecondaryCta}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredPresets.map((preset, idx) => {
              const cover = resolvePresetCover(preset);
              const firstSlide = preset.slides[0];
              const isFlagship = idx === 0;
              return (
                <TiltSurface
                  key={preset.id}
                  maxTiltDeg={4}
                  scaleOnHover={1.014}
                  style={{ '--stagger-delay': `${idx * 45}ms` } as React.CSSProperties}
                  className="bayan-stagger-item rounded-2xl flex"
                >
                  <button
                    type="button"
                    onClick={() => onApplyPresetAndEnter(preset)}
                    className={`bayan-cta-anticipation group w-full text-start rounded-2xl overflow-hidden border bg-white dark:bg-[#12151D] hover:border-[#B8862D] dark:hover:border-[#D4A853] flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] ${
                      isFlagship
                        ? 'border-[#C9963B]/70 dark:border-[#D4A853]/65 shadow-md'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-200 dark:bg-slate-900">
                      <LoadedImage
                        src={cover}
                        alt={preset.name}
                        loading="lazy"
                        spinnerSize="sm"
                        wrapperClassName="relative w-full h-full bg-slate-200 dark:bg-slate-900"
                        className="w-full h-full object-cover transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                      />
                      <div className="absolute inset-0 z-[5] bg-gradient-to-t from-black/80 via-black/35 to-black/20" />
                      {firstSlide && (
                        <p
                          dir="rtl"
                          style={{
                            fontFamily: `"${preset.typography.arabicFont || 'KFGQPC Uthmanic Script HAFS'}", "KFGQPC Uthmanic Script HAFS", "Amiri Quran", serif`,
                          }}
                          className="absolute inset-x-5 bottom-4 z-10 text-base text-[#F8F5EE] line-clamp-2 leading-[2] py-1 text-center font-arabic-uthmanic"
                        >
                          {firstSlide.arabicText}
                        </p>
                      )}
                    </div>
                    <div className="p-5 flex-1 w-full flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                          {preset.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-zinc-400">{preset.summary}</p>
                      </div>
                      <span className="bayan-follow-through inline-flex items-center gap-1.5 text-xs font-semibold text-[#B8862D] dark:text-[#D4A853]">
                        <span>{c.useTemplateAction}</span>
                        <DirectionArrow className="w-3.5 h-3.5 bayan-cta-arrow" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                </TiltSurface>
              );
            })}
          </div>
        </section>

        {/* Nature Photography & Quran Library Gateway */}
        <section
          id="library"
          className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#11141B] py-16"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#B8862D] dark:text-[#D4A853]">
                  {c.browseLibraryLabel}
                </p>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {c.browseLibraryTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onEnterStudio('quran')}
                className="bayan-cta-anticipation inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-white/15 text-slate-800 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <span>{c.browseLibraryCta}</span>
                <DirectionArrow className="w-3.5 h-3.5 bayan-cta-arrow" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {galleryPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 bg-[#F4F5F7] dark:bg-[#151923]"
                >
                  <LoadedImage
                    src={photo.src}
                    alt={photo.name}
                    loading="lazy"
                    spinnerSize="sm"
                    wrapperClassName="relative aspect-[4/3] w-full overflow-hidden bg-slate-200 dark:bg-slate-800"
                    className="w-full h-full object-cover"
                  />
                  <div className="p-3">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {photo.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                      {photo.mood}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Conversion & Workspace Security Band */}
        <section id="security" className="py-16 lg:py-20 max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151D] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {c.ctaHeading}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-300 leading-relaxed">
                {c.ctaSub}
              </p>
              <p className="flex items-start gap-2 pt-1 text-xs sm:text-sm font-medium text-[#8C6114] dark:text-[#D4A853] leading-relaxed">
                <Globe className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{c.shareWorldwideText}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onEnterStudio('studio')}
                className="bayan-cta-anticipation inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] whitespace-nowrap shrink-0"
              >
                <span>{c.ctaPrimary}</span>
                <DirectionArrow className="w-4 h-4 bayan-cta-arrow" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleShareWorldwide}
                className="bayan-squash-press inline-flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium border border-slate-200 dark:border-white/15 text-slate-700 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] whitespace-nowrap shrink-0"
              >
                {copiedShareLink ? (
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Share2 className="w-4 h-4 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />
                )}
                <span>{copiedShareLink ? c.shareLinkCopied : c.shareLinkBtn}</span>
              </button>

              {currentUser ? (
                <span className="inline-flex items-center gap-2 px-4 py-3 rounded-lg text-xs font-medium border border-slate-200 dark:border-white/15 text-slate-700 dark:text-zinc-200">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>
                    {c.ctaSignedIn} {currentUser.name}
                  </span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="bayan-squash-press inline-flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium border border-slate-200 dark:border-white/15 text-slate-700 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] whitespace-nowrap shrink-0"
                >
                  <span>{c.ctaSignIn}</span>
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer with Language & Theme Switches */}
      <footer className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D0F14] py-8">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <BrandLogo className="w-7 h-7" alt={t.brandName} />
            <div className="text-xs text-slate-500 dark:text-zinc-400">
              <span className="font-semibold text-slate-900 dark:text-white">
                {t.brandName}
              </span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span>{c.footerNote}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <LanguagePicker
              value={language}
              onChange={onChangeLanguage}
              ariaLabel={t.languageLabel}
              variant="compact"
              align="end"
            />

            <button
              type="button"
              onClick={() => onChangeTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? c.themeToggleLight : c.themeToggleDark}
              className="bayan-squash-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-white/10 bg-[#F4F5F7] dark:bg-[#14171F] text-slate-700 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{theme === 'dark' ? c.themeToggleLight : c.themeToggleDark}</span>
            </button>
          </div>
        </div>

        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-6 pt-5 border-t border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-zinc-400">
          <span className="font-medium text-slate-700 dark:text-zinc-300">{t.creditsHeading}</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>{t.creditsQuranSource}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span>{t.creditsAudioSource}</span>
          </div>
        </div>

        <nav
          aria-label="Legal and Compliance Navigation"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-4 pt-4 border-t border-slate-200/60 dark:border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-[11px] text-slate-600 dark:text-zinc-400"
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {onOpenLegal && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="font-medium hover:text-[#8C6114] dark:hover:text-[#D4A853] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] rounded"
                >
                  {t.legalPrivacy}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="font-medium hover:text-[#8C6114] dark:hover:text-[#D4A853] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] rounded"
                >
                  {t.legalTerms}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLegal('cookies')}
                  className="font-medium hover:text-[#8C6114] dark:hover:text-[#D4A853] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] rounded"
                >
                  {t.legalCookies}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLegal('refund')}
                  className="font-medium hover:text-[#8C6114] dark:hover:text-[#D4A853] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] rounded"
                >
                  {t.legalRefund}
                </button>
              </>
            )}
            {onOpenCookiePrefs && (
              <button
                type="button"
                onClick={onOpenCookiePrefs}
                className="font-medium hover:text-[#8C6114] dark:hover:text-[#D4A853] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] rounded"
              >
                {t.cookiePrefsBtn}
              </button>
            )}
          </div>
        </nav>
      </footer>
    </div>
  );
};
