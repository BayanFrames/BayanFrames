import React, { useEffect, useRef, useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  AppSection,
  AudioConfig,
  BackgroundSettings,
  OrnamentSettings,
  QuranSlide,
  StudioPreset,
  StudioProject,
  TypographySettings,
  VideoFormatId,
} from './types';
import { INCLUDED_PHOTOS, INCLUDED_VIDEOS, STUDIO_PRESETS } from './src/data/backgrounds';
import {
  BUILTIN_COLLECTION,
  RECITERS,
  SURAH_INDEX,
  buildAudioUrl,
  formatSlideReferenceLabel,
  resolveSlidesAudioForReciter,
} from './src/data/quranLibrary';
import { isMadaniNumberedReciter } from './src/data/riwayahAyahMap';
import { StudioHeader } from './src/components/StudioHeader';
import { InspectorPanel, InspectorTab } from './src/components/InspectorPanel';
import { CanvasStage } from './src/components/CanvasStage';
import { QuranBrowserView } from './src/components/QuranBrowserView';
import { TemplatesView } from './src/components/TemplatesView';
import { ExportView } from './src/components/ExportView';
import { SettingsDrawer } from './src/components/SettingsDrawer';
import { HomePage } from './src/components/HomePage';
import { BrandLogo } from './src/components/BrandLogo';
import { AuthModal } from './src/components/AuthModal';
import { useAuth } from './src/contexts/AuthContext';
import { playLogoIntroSfx, stopLogoIntroSfx } from './src/services/introSfx';
import {
  measureSlidesRecitationDurations,
  verifySlidesAudioAvailability,
} from './src/services/audioTiming';
import { ExportCodecPreference, ExportResult } from './src/services/videoExporter';
import {
  AppLanguage,
  AppTheme,
  getTranslations,
  isRtlLanguage,
  isValidAppLanguage,
} from './src/data/i18n';
import { getRouteSeoMeta } from './src/data/seoMeta';
import { LegalPage, LegalTabId } from './src/components/LegalPage';
import { CookieConsentBanner, CookieConsentChoice } from './src/components/CookieConsentBanner';
import { OfflineIndicator } from './src/components/OfflineIndicator';
import {
  StudioWorkspaceSnapshot,
  loadLocalStudioDraft,
  saveLocalStudioDraft,
} from './src/services/studioPersistence';
import { loadCloudStudioDraft, saveCloudStudioDraft } from './src/firebase';
import { sanitizeMediaUrl } from './src/utils/safeUrl';
import { Compass, Loader2, Lock } from 'lucide-react';

const DEFAULT_RECITER_ID = 'ea_yasser_dosari';

const INITIAL_PRESET =
  STUDIO_PRESETS.find((p) => p.id === 'preset-khatam-kursi') || STUDIO_PRESETS[0];

const DEFAULT_FATIHA_COLLECTION =
  BUILTIN_COLLECTION.find((c) => c.id === 'fatiha') || BUILTIN_COLLECTION[0];

function createDefaultFatihaSlides(): QuranSlide[] {
  const surahMeta = SURAH_INDEX[0];
  return DEFAULT_FATIHA_COLLECTION.verses.map((v, idx) => ({
    id: `default-fatiha-${v.ayahNumber}-${idx}`,
    surahNumber: v.surahNumber,
    surahNameArabic: surahMeta.name,
    surahNameEnglish: surahMeta.englishName,
    ayahNumber: v.ayahNumber,
    arabicText: v.arabicText,
    translationText: v.translationText,
    referenceLabel: formatSlideReferenceLabel(
      surahMeta.englishName,
      v.surahNumber,
      v.ayahNumber,
      v.arabicText
    ),
    durationSec: Math.max(
      4,
      Math.min(28, Math.round(v.arabicText.split(/\s+/).length * 0.65 + 2.5))
    ),
    audioUrl: buildAudioUrl(
      v.globalAyahNumber,
      DEFAULT_RECITER_ID,
      v.surahNumber,
      v.ayahNumber
    ),
  }));
}

function createInitialProject(): StudioProject {
  return {
    title: DEFAULT_FATIHA_COLLECTION.title,
    formatId: 'reels-tiktok-shorts',
    customWidth: 1080,
    customHeight: 1920,
    background: {
      kind: 'design',
      photoId: 'desert-dusk',
      videoId: INCLUDED_VIDEOS[0].id,
      designId: 'misty-mountains-ink',
      customMediaUrl: null,
      customMediaName: null,
      scrimOpacity: 0.15,
      blurPx: 0,
      vignette: 0.4,
      motion: 'static',
    },
    typography: {
      arabicFont: 'Kufam',
      translationFont: 'Plus Jakarta Sans',
      arabicScale: 1,
      translationScale: 1,
      textColor: '#F1F5F9',
      accentColor: '#D4A853',
      showTranslation: true,
      showReference: true,
      referenceFormat: 'bilingual',
      referenceStyle: 'ornamented',
      referencePosition: 'bottom-footer',
      referenceScale: 1,
      showBismillah: false,
      showAyahNumber: true,
    },
    ornaments: {
      layout: 'glass-card',
      animation: 'fade-float',
      showFrame: true,
      showProgressBar: true,
      watermark: '',
      watermarkLogoUrl: null,
      watermarkLogoName: null,
      watermarkLogoPosition: 'bottom-right',
      watermarkLogoOpacity: 0.45,
      watermarkLogoScale: 0.12,
      showBayanBadge: true,
      bayanBadgeCorner: 'top-left',
      bayanBadgeMode: 'logo',
      bayanBadgeVariant: 'dark',
      bayanBadgeScale: 1.3,
      bayanBadgeOpacity: 0.85,
    },
    slides: createDefaultFatihaSlides(),
    audio: {
      mode: 'reciter',
      reciterId: DEFAULT_RECITER_ID,
      customAudioUrl: null,
      customAudioName: null,
      volume: 0.9,
      autoFitDuration: true,
      ambientSound: 'none',
      ambientVolume: 0,
    },
  };
}

export function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [curtainPhase, setCurtainPhase] = useState<'idle' | 'cover' | 'hold' | 'uncover'>(
    prefersReducedMotion ? 'idle' : 'hold'
  );
  const [curtainDirection, setCurtainDirection] = useState<'forward' | 'back'>('forward');
  const [curtainId, setCurtainId] = useState(0);
  const [enteredViaCurtain, setEnteredViaCurtain] = useState(!prefersReducedMotion);
  const routeTimersRef = useRef<number[]>([]);
  const fallbackProjectRef = useRef<StudioProject | null>(null);
  if (!fallbackProjectRef.current) {
    fallbackProjectRef.current = createInitialProject();
  }
  const initialDraftRef = useRef<StudioWorkspaceSnapshot | null | undefined>(undefined);
  if (initialDraftRef.current === undefined) {
    initialDraftRef.current = loadLocalStudioDraft(null, fallbackProjectRef.current);
  }
  const bootDraft = initialDraftRef.current;
  const restoredOnBootRef = useRef<boolean>(Boolean(bootDraft));

  const [project, setProject] = useState<StudioProject>(() =>
    bootDraft ? bootDraft.project : fallbackProjectRef.current!
  );
  const [animationPreviewNonce, setAnimationPreviewNonce] = useState(0);
  const {
    firebaseUser,
    currentUser,
    isGuestMode,
    authLoading,
    isLoginModalOpen,
    loginModalMode,
    openLoginModal,
    closeLoginModal,
    enterGuestMode,
    signOutUser,
  } = useAuth();
  const canAccessStudio = Boolean(currentUser || isGuestMode);
  const pendingPostAuthRef = useRef<
    | { type: 'enter-studio'; section: AppSection }
    | { type: 'apply-preset'; preset: StudioPreset }
    | null
  >(null);
  const [activeSection, setActiveSection] = useState<AppSection>(() =>
    bootDraft ? bootDraft.activeSection : 'studio'
  );
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>(() =>
    bootDraft ? bootDraft.inspectorTab : 'size'
  );
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(() =>
    bootDraft ? bootDraft.activeSlideIndex : 0
  );
  const [isExporting, setIsExporting] = useState(false);
  const [isSyncingAudio, setIsSyncingAudio] = useState(false);
  const audioSyncRunIdRef = useRef(0);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [exportResults, setExportResults] = useState<ExportResult[]>([]);
  const exportResultsRef = useRef<ExportResult[]>([]);
  exportResultsRef.current = exportResults;
  useEffect(() => {
    return () => {
      for (const r of exportResultsRef.current) {
        if (r.url?.startsWith('blob:')) {
          URL.revokeObjectURL(r.url);
        }
      }
    };
  }, []);
  const [selectedExportFormats, setSelectedExportFormats] = useState<VideoFormatId[]>(() =>
    bootDraft ? bootDraft.selectedExportFormats : [INITIAL_PRESET.formatId]
  );
  const [exportQualityScale, setExportQualityScale] = useState<1 | 0.67>(() =>
    bootDraft ? bootDraft.exportQualityScale : 1
  );
  const [exportCodecPref, setExportCodecPref] = useState<ExportCodecPreference>(() =>
    bootDraft ? bootDraft.exportCodecPref : 'auto'
  );
  const [showCookieBanner, setShowCookieBanner] = useState<boolean>(() => {
    try {
      return !localStorage.getItem('bayan_cookie_consent');
    } catch {
      return false;
    }
  });

  const handleSaveCookieConsent = (choice: CookieConsentChoice) => {
    try {
      localStorage.setItem(
        'bayan_cookie_consent',
        JSON.stringify({ choice, updatedAt: new Date().toISOString() })
      );
    } catch {
      // ignore storage restrictions
    }
    const win = window as Window & { gtag?: (...args: unknown[]) => void };
    if (typeof win.gtag === 'function') {
      win.gtag('consent', 'update', {
        analytics_storage: choice === 'all' ? 'granted' : 'denied',
      });
    }
    setShowCookieBanner(false);
  };

  const hasSentInitialGaPageRef = useRef(false);

  const handleSignOut = async () => {
    pendingPostAuthRef.current = null;
    await signOutUser();
  };

  useEffect(() => {
    if (location.pathname === '/login') {
      openLoginModal('login');
      navigate('/', { replace: true });
    } else if (location.pathname === '/signup') {
      openLoginModal('signup');
      navigate('/', { replace: true });
    }
  }, [location.pathname, navigate]);

  const [theme, setTheme] = useState<AppTheme>(() => {
    let resolved: AppTheme = 'dark';
    try {
      const saved = localStorage.getItem('bayan_theme');
      if (saved === 'light') resolved = 'light';
    } catch {
      resolved = 'dark';
    }
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', resolved === 'dark');
    }
    return resolved;
  });

  const [language, setLanguage] = useState<AppLanguage>(() => {
    let resolved: AppLanguage = 'ar';
    try {
      const saved = localStorage.getItem('bayan_lang');
      if (isValidAppLanguage(saved)) resolved = saved;
    } catch {
      resolved = 'ar';
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = resolved;
      document.documentElement.dir = isRtlLanguage(resolved) ? 'rtl' : 'ltr';
    }
    return resolved;
  });

  const t = getTranslations(language);

  // Apply Dark/Light class to <html>, sync square SVG favicon logo, and persist preferences
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    const svgFaviconHref = '/favicon.svg';
    let svgIcon = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]');
    if (!svgIcon) {
      svgIcon = document.createElement('link');
      svgIcon.rel = 'icon';
      svgIcon.type = 'image/svg+xml';
      document.head.appendChild(svgIcon);
    }
    svgIcon.href = svgFaviconHref;
    try {
      localStorage.setItem('bayan_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRtlLanguage(language) ? 'rtl' : 'ltr';
    try {
      localStorage.setItem('bayan_lang', language);
    } catch {
      // ignore storage errors
    }
  }, [language]);

  useEffect(() => {
    const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.content = content;
    };

    const routeForMeta =
      isLoginModalOpen && loginModalMode === 'signup'
        ? '/signup'
        : isLoginModalOpen
        ? '/login'
        : location.pathname;

    const meta = getRouteSeoMeta(routeForMeta, language);
    const canonicalUrl = `${window.location.origin}${meta.canonicalPath}`;
    const ogImageUrl = `${window.location.origin}/og-image.jpg?v=4`;

    document.title = meta.title;
    upsertMeta('name', 'description', meta.description);
    upsertMeta('name', 'robots', meta.robots);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:image', ogImageUrl);
    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);
    upsertMeta('name', 'twitter:image', ogImageUrl);

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    if (!hasSentInitialGaPageRef.current) {
      hasSentInitialGaPageRef.current = true;
    } else {
      const win = window as Window & { gtag?: (...args: unknown[]) => void };
      if (typeof win.gtag === 'function') {
        win.gtag('event', 'page_view', {
          page_path: meta.canonicalPath,
          page_title: meta.title,
          page_location: canonicalUrl,
        });
      }
    }
  }, [location.pathname, language, isLoginModalOpen, loginModalMode]);

  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [isBgImageLoading, setIsBgImageLoading] = useState(false);
  const [bgVideo, setBgVideo] = useState<HTMLVideoElement | null>(null);
  const [bgVideoPosterImg, setBgVideoPosterImg] = useState<HTMLImageElement | null>(null);
  const [isBgVideoLoading, setIsBgVideoLoading] = useState(false);
  const [bgVideoError, setBgVideoError] = useState(false);
  const [watermarkImage, setWatermarkImage] = useState<HTMLImageElement | null>(null);

  const mergeSlidesById = (
    prevSlides: QuranSlide[],
    updates: QuranSlide[],
    includeDuration: boolean
  ): QuranSlide[] => {
    if (updates.length === 0) return prevSlides;
    const byId = new Map<string, QuranSlide>();
    for (const s of updates) byId.set(s.id, s);
    let changed = false;
    const next = prevSlides.map((cur) => {
      const match = byId.get(cur.id);
      if (!match) return cur;
      const merged: QuranSlide = {
        ...cur,
        ...(includeDuration ? { durationSec: match.durationSec } : {}),
        audioUrl: match.audioUrl,
        extraAudioUrls: match.extraAudioUrls,
        audioMergeRange: match.audioMergeRange,
        audioStartSec: match.audioStartSec,
        audioEndSec: match.audioEndSec,
        audioUnavailableReason: match.audioUnavailableReason,
      };
      if (
        merged.durationSec === cur.durationSec &&
        merged.audioUrl === cur.audioUrl &&
        merged.audioStartSec === cur.audioStartSec &&
        merged.audioEndSec === cur.audioEndSec &&
        merged.audioUnavailableReason === cur.audioUnavailableReason &&
        merged.extraAudioUrls === cur.extraAudioUrls &&
        merged.audioMergeRange === cur.audioMergeRange
      ) {
        return cur;
      }
      changed = true;
      return merged;
    });
    return changed ? next : prevSlides;
  };

  const syncSlidesToAudio = async (
    slidesInput?: QuranSlide[],
    expectedReciterId?: string,
    existingRunId?: number,
    options?: { manual?: boolean }
  ) => {
    const targetSlides = slidesInput || project.slides;
    if (!targetSlides.some((s) => s.audioUrl)) return;
    const reciterGuard = expectedReciterId ?? project.audio.reciterId;
    const runId = existingRunId ?? ++audioSyncRunIdRef.current;
    const isManual = Boolean(options?.manual);
    const shouldCancel = () => runId !== audioSyncRunIdRef.current;

    setIsSyncingAudio(true);
    try {
      const synced = await measureSlidesRecitationDurations(targetSlides, 0.08, {
        shouldCancel,
        refineMp3QuranWaveforms: isManual,
        maxAutoMeasureCount: isManual ? Number.POSITIVE_INFINITY : 12,
        onBatchProgress: (batchUpdates) => {
          if (shouldCancel()) return;
          setProject((prev) => {
            if (prev.audio.reciterId !== reciterGuard) return prev;
            const nextSlides = mergeSlidesById(prev.slides, batchUpdates, true);
            return nextSlides === prev.slides ? prev : { ...prev, slides: nextSlides };
          });
        },
      });
      if (shouldCancel()) return;
      setProject((prev) => {
        if (prev.audio.reciterId !== reciterGuard) return prev;
        const nextSlides = mergeSlidesById(prev.slides, synced, true);
        return nextSlides === prev.slides ? prev : { ...prev, slides: nextSlides };
      });
    } finally {
      if (runId === audioSyncRunIdRef.current) {
        setIsSyncingAudio(false);
      }
    }
  };

  useEffect(() => {
    if (project.audio.mode !== 'reciter') return;
    const activeReciter = RECITERS.find(
      (r) => r.id === project.audio.reciterId || r.edition === project.audio.reciterId
    );
    const needsRefresh =
      activeReciter?.source === 'mp3quran-timed' ||
      isMadaniNumberedReciter(activeReciter) ||
      activeReciter?.riwayah === "Al-Douri 'an Abi Amr" ||
      activeReciter?.riwayah === "Al-Soosi 'an Abi Amr";

    if (needsRefresh) {
      const bootRunId = ++audioSyncRunIdRef.current;
      const bootReciterId = project.audio.reciterId;
      void (async () => {
        const resolved = await resolveSlidesAudioForReciter(project.slides, bootReciterId);
        if (bootRunId !== audioSyncRunIdRef.current) return;
        setProject((prev) => {
          if (prev.audio.reciterId !== bootReciterId) return prev;
          const nextSlides = mergeSlidesById(prev.slides, resolved, false);
          return nextSlides === prev.slides ? prev : { ...prev, slides: nextSlides };
        });
        if (project.audio.autoFitDuration) {
          await syncSlidesToAudio(resolved, bootReciterId, bootRunId);
        }
      })();
      return;
    }

    if (!restoredOnBootRef.current && project.audio.autoFitDuration) {
      void syncSlidesToAudio(project.slides);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Preload active background image whenever source changes
  useEffect(() => {
    const kind = project.background.kind;
    if (kind !== 'photo' && kind !== 'custom-image') {
      setBgImage(null);
      setIsBgImageLoading(false);
      return;
    }

    const rawSrc =
      kind === 'custom-image' && project.background.customMediaUrl
        ? project.background.customMediaUrl
        : INCLUDED_PHOTOS.find((p) => p.id === project.background.photoId)?.src ||
          INCLUDED_PHOTOS[0].src;

    const src = sanitizeMediaUrl(rawSrc, { allowBlob: true, allowRelative: true, allowSafeDataImage: true });
    if (!src) {
      setBgImage(null);
      setIsBgImageLoading(false);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) {
        setBgImage(img);
        setIsBgImageLoading(false);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setBgImage(null);
        setIsBgImageLoading(false);
      }
    };
    img.src = src;

    if (img.complete && img.naturalWidth > 0) {
      setBgImage(img);
      setIsBgImageLoading(false);
    } else {
      setIsBgImageLoading(true);
    }

    return () => {
      cancelled = true;
    };
  }, [
    project.background.kind,
    project.background.photoId,
    project.background.customMediaUrl,
  ]);

  // Preload custom translucent creator watermark logo whenever selected
  useEffect(() => {
    const rawLogo = project.ornaments.watermarkLogoUrl;
    if (!rawLogo) {
      setWatermarkImage(null);
      return;
    }
    const safeSrc = sanitizeMediaUrl(rawLogo, {
      allowBlob: true,
      allowRelative: true,
      allowSafeDataImage: true,
      maxDataUrlLength: 400_000,
    });
    if (!safeSrc) {
      setWatermarkImage(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    if (!safeSrc.startsWith('blob:') && !safeSrc.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (!cancelled) setWatermarkImage(img);
    };
    img.onerror = () => {
      if (!cancelled) setWatermarkImage(null);
    };
    img.src = safeSrc;
    if (img.complete && img.naturalWidth > 0) {
      setWatermarkImage(img);
    }
    return () => {
      cancelled = true;
    };
  }, [project.ornaments.watermarkLogoUrl]);

  // Preload included or custom background video & poster if selected, with loading/buffering tracking
  useEffect(() => {
    const kind = project.background.kind;
    let src: string | null = null;
    let posterSrc: string | null = null;
    if (kind === 'video') {
      const meta =
        INCLUDED_VIDEOS.find((v) => v.id === project.background.videoId) || INCLUDED_VIDEOS[0];
      src = meta.src;
      posterSrc = meta.poster;
    } else if (kind === 'custom-video' && project.background.customMediaUrl) {
      src = sanitizeMediaUrl(project.background.customMediaUrl, { allowBlob: true, allowRelative: true });
    }

    if (!src) {
      setBgVideo(null);
      setBgVideoPosterImg(null);
      setIsBgVideoLoading(false);
      setBgVideoError(false);
      return;
    }

    let cancelled = false;
    setBgVideo(null);
    setIsBgVideoLoading(true);
    setBgVideoError(false);

    if (posterSrc) {
      const posterImg = new Image();
      posterImg.crossOrigin = 'anonymous';
      posterImg.onload = () => {
        if (!cancelled) setBgVideoPosterImg(posterImg);
      };
      posterImg.src = posterSrc;
    } else {
      setBgVideoPosterImg(null);
    }

    const vid = document.createElement('video');
    if (!src.startsWith('blob:') && !src.startsWith('data:')) {
      vid.crossOrigin = 'anonymous';
    }
    vid.src = src;
    vid.muted = true;
    vid.loop = true;
    vid.playsInline = true;
    vid.preload = 'auto';

    let initialSeekDone = false;

    const markReady = () => {
      if (cancelled) return;
      if (!initialSeekDone) {
        initialSeekDone = true;
        if (vid.currentTime < 0.05) {
          try {
            vid.currentTime = 0.05;
          } catch {
            // ignore seek error on initial frame
          }
        }
      }
      setBgVideo((prev) => (prev === vid ? prev : vid));
      setIsBgVideoLoading(false);
      setBgVideoError(false);
    };
    const markBuffering = () => {
      if (cancelled) return;
      if (vid.readyState < 2) {
        setIsBgVideoLoading(true);
      }
    };
    const markPlayingReady = () => {
      if (cancelled) return;
      setIsBgVideoLoading(false);
    };
    const handleEnded = () => {
      if (cancelled) return;
      vid.loop = true;
      try {
        vid.currentTime = 0;
      } catch {
        // ignore seek error
      }
      vid.play().catch(() => {});
    };
    const markError = () => {
      if (cancelled) return;
      setIsBgVideoLoading(false);
      setBgVideoError(true);
    };

    vid.addEventListener('loadeddata', markReady);
    vid.addEventListener('canplay', markReady);
    vid.addEventListener('playing', markPlayingReady);
    vid.addEventListener('seeked', markPlayingReady);
    vid.addEventListener('waiting', markBuffering);
    vid.addEventListener('stalled', markBuffering);
    vid.addEventListener('ended', handleEnded);
    vid.addEventListener('error', markError);
    vid.load();

    return () => {
      cancelled = true;
      vid.removeEventListener('loadeddata', markReady);
      vid.removeEventListener('canplay', markReady);
      vid.removeEventListener('playing', markPlayingReady);
      vid.removeEventListener('seeked', markPlayingReady);
      vid.removeEventListener('waiting', markBuffering);
      vid.removeEventListener('stalled', markBuffering);
      vid.removeEventListener('ended', handleEnded);
      vid.removeEventListener('error', markError);
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
    };
  }, [
    project.background.kind,
    project.background.videoId,
    project.background.customMediaUrl,
  ]);

  const handleChangeFormat = (
    formatId: VideoFormatId,
    customW?: number,
    customH?: number
  ) => {
    setProject((prev) => ({
      ...prev,
      formatId,
      customWidth: customW ?? prev.customWidth,
      customHeight: customH ?? prev.customHeight,
    }));
    setSelectedExportFormats([formatId]);
  };

  const handleUpdateBackground = (patch: Partial<BackgroundSettings>) => {
    setProject((prev) => ({
      ...prev,
      background: { ...prev.background, ...patch },
    }));
  };

  const handleUpdateTypography = (patch: Partial<TypographySettings>) => {
    setProject((prev) => ({
      ...prev,
      typography: { ...prev.typography, ...patch },
    }));
  };

  const handleUpdateOrnaments = (patch: Partial<OrnamentSettings>) => {
    setProject((prev) => ({
      ...prev,
      ornaments: { ...prev.ornaments, ...patch },
    }));
  };

  const handleUpdateAudio = (patch: Partial<AudioConfig>) => {
    const enablingAutoFit = patch.autoFitDuration === true && !project.audio.autoFitDuration;
    const switchingToReciter = patch.mode === 'reciter' && project.audio.mode !== 'reciter';
    const nextAutoFit = patch.autoFitDuration ?? project.audio.autoFitDuration;
    const nextMode = patch.mode ?? project.audio.mode;
    setProject((prev) => ({
      ...prev,
      audio: {
        ...prev.audio,
        ...patch,
        ambientSound: 'none',
        ambientVolume: 0,
      },
    }));
    if ((enablingAutoFit || switchingToReciter) && nextMode === 'reciter' && nextAutoFit) {
      void syncSlidesToAudio(project.slides);
    }
  };

  const handleChangeReciter = async (reciterId: string) => {
    const runId = ++audioSyncRunIdRef.current;
    const currentSlidesSnapshot = project.slides;
    const shouldAutoFit = project.audio.autoFitDuration;
    const shouldCancel = () => runId !== audioSyncRunIdRef.current;
    setProject((prev) => ({
      ...prev,
      audio: { ...prev.audio, reciterId, mode: 'reciter' },
    }));
    const resolvedSlides = await resolveSlidesAudioForReciter(currentSlidesSnapshot, reciterId);
    if (shouldCancel()) return;
    setProject((prev) => {
      if (prev.audio.reciterId !== reciterId) return prev;
      const nextSlides = mergeSlidesById(prev.slides, resolvedSlides, true);
      return nextSlides === prev.slides ? prev : { ...prev, slides: nextSlides };
    });
    if (shouldAutoFit) {
      await syncSlidesToAudio(resolvedSlides, reciterId, runId);
    } else {
      const checked = await verifySlidesAudioAvailability(resolvedSlides, {
        shouldCancel,
        maxChecks: 24,
      });
      if (shouldCancel()) return;
      setProject((prev) => {
        if (prev.audio.reciterId !== reciterId) return prev;
        const nextSlides = mergeSlidesById(prev.slides, checked, false);
        return nextSlides === prev.slides ? prev : { ...prev, slides: nextSlides };
      });
    }
  };

  const handleUpdateSlide = (idx: number, patch: Partial<QuranSlide>) => {
    setProject((prev) => {
      const nextSlides = [...prev.slides];
      if (!nextSlides[idx]) return prev;
      nextSlides[idx] = { ...nextSlides[idx], ...patch };
      return { ...prev, slides: nextSlides };
    });
  };

  const handleReplaceSlides = (slides: QuranSlide[], title?: string) => {
    const runId = ++audioSyncRunIdRef.current;
    const expectedReciterId = project.audio.reciterId;
    const mode = project.audio.mode;
    const autoFit = project.audio.autoFitDuration;
    const shouldCancel = () => runId !== audioSyncRunIdRef.current;
    setProject((prev) => ({
      ...prev,
      title: title || prev.title,
      slides,
    }));
    setActiveSlideIndex(0);
    if (mode === 'reciter') {
      if (autoFit) {
        void syncSlidesToAudio(slides, expectedReciterId, runId);
      } else {
        void (async () => {
          const checked = await verifySlidesAudioAvailability(slides, {
            shouldCancel,
            maxChecks: 24,
          });
          if (shouldCancel()) return;
          setProject((prev) => {
            if (prev.audio.reciterId !== expectedReciterId) return prev;
            const nextSlides = mergeSlidesById(prev.slides, checked, false);
            return nextSlides === prev.slides ? prev : { ...prev, slides: nextSlides };
          });
        })();
      }
    }
  };

  const handleAddCustomSlide = () => {
    const newSlide: QuranSlide = {
      id: `custom-${Date.now()}`,
      arabicText: 'سُبْحَانَ ٱللَّهِ وَبِحَمْدِهِ',
      translationText: 'Glory be to Allah and praise Him.',
      referenceLabel: 'Custom Slide',
      durationSec: 5,
    };
    setProject((prev) => {
      const next = [...prev.slides, newSlide];
      setActiveSlideIndex(next.length - 1);
      return { ...prev, slides: next };
    });
    setInspectorTab('quran');
  };

  const handleDeleteSlide = (idx: number) => {
    setProject((prev) => {
      if (prev.slides.length <= 1) return prev;
      const next = prev.slides.filter((_, i) => i !== idx);
      setActiveSlideIndex((cur) => Math.max(0, Math.min(cur, next.length - 1)));
      return { ...prev, slides: next };
    });
  };

  const handleApplyPreset = async (preset: StudioPreset) => {
    const runId = ++audioSyncRunIdRef.current;
    const reciterId = preset.audio?.reciterId || project.audio.reciterId;
    const nextAudioMode = project.audio.mode;
    const shouldFit = nextAudioMode === 'reciter' && project.audio.autoFitDuration;

    setProject((prev) => ({
      ...prev,
      title: preset.name,
      formatId: preset.formatId,
      background: { ...prev.background, ...preset.background },
      typography: { ...prev.typography, ...preset.typography },
      ornaments: { ...prev.ornaments, ...preset.ornaments },
      audio: {
        ...prev.audio,
        ...(preset.audio || {}),
        reciterId,
        ambientSound: 'none',
        ambientVolume: 0,
      },
      slides: preset.slides,
    }));
    setActiveSlideIndex(0);
    setSelectedExportFormats([preset.formatId]);
    setInspectorTab('size');
    setActiveSection('studio');

    try {
      const resolvedSlides = await resolveSlidesAudioForReciter(preset.slides, reciterId);
      if (runId !== audioSyncRunIdRef.current) return;
      setProject((prev) => {
        if (prev.audio.reciterId !== reciterId) return prev;
        const nextSlides = mergeSlidesById(prev.slides, resolvedSlides, false);
        return nextSlides === prev.slides ? prev : { ...prev, slides: nextSlides };
      });
      if (shouldFit) {
        await syncSlidesToAudio(resolvedSlides, reciterId, runId);
      }
    } catch {
      // keep preset slides intact if audio timing lookup fails
    }
  };

  useEffect(() => {
    if (activeSection === 'export') {
      setSelectedExportFormats((prev) =>
        prev.includes(project.formatId) ? prev : [project.formatId, ...prev]
      );
    }
  }, [activeSection, project.formatId]);

  const buildStateSignature = (
    proj: StudioProject,
    section: AppSection,
    tab: InspectorTab,
    slideIdx: number,
    formats: VideoFormatId[],
    quality: 1 | 0.67,
    codec: ExportCodecPreference
  ): string =>
    JSON.stringify({
      proj,
      section,
      tab,
      slideIdx,
      formats,
      quality,
      codec,
    });

  const lastPersistedSignatureRef = useRef<string>(
    buildStateSignature(
      project,
      activeSection,
      inspectorTab,
      activeSlideIndex,
      selectedExportFormats,
      exportQualityScale,
      exportCodecPref
    )
  );
  const currentSavedAtRef = useRef<number>(bootDraft ? bootDraft.savedAtMs : 0);
  const hasUserEditedRef = useRef<boolean>(false);
  const pendingCloudSyncRef = useRef<boolean>(false);
  const latestSnapshotRef = useRef<StudioWorkspaceSnapshot>({
    version: 1,
    savedAtMs: bootDraft ? bootDraft.savedAtMs : Date.now(),
    project,
    activeSection,
    inspectorTab,
    activeSlideIndex,
    selectedExportFormats,
    exportQualityScale,
    exportCodecPref,
  });
  const firebaseUserRef = useRef(firebaseUser);
  firebaseUserRef.current = firebaseUser;

  const applyRestoredSnapshot = (snap: StudioWorkspaceSnapshot) => {
    lastPersistedSignatureRef.current = buildStateSignature(
      snap.project,
      snap.activeSection,
      snap.inspectorTab,
      snap.activeSlideIndex,
      snap.selectedExportFormats,
      snap.exportQualityScale,
      snap.exportCodecPref
    );
    currentSavedAtRef.current = snap.savedAtMs;
    latestSnapshotRef.current = snap;
    setProject(snap.project);
    setActiveSection(snap.activeSection);
    setInspectorTab(snap.inspectorTab);
    setActiveSlideIndex(snap.activeSlideIndex);
    setSelectedExportFormats(snap.selectedExportFormats);
    setExportQualityScale(snap.exportQualityScale);
    setExportCodecPref(snap.exportCodecPref);
  };

  // Hydrate newer user-scoped local or cloud draft upon authentication resolution
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!uid) return;
    let cancelled = false;

    const localUserDraft = loadLocalStudioDraft(uid, fallbackProjectRef.current!);
    if (
      localUserDraft &&
      !hasUserEditedRef.current &&
      localUserDraft.savedAtMs > currentSavedAtRef.current
    ) {
      applyRestoredSnapshot(localUserDraft);
    }

    void loadCloudStudioDraft(uid, fallbackProjectRef.current!)
      .then((cloudDraft) => {
        if (cancelled || !cloudDraft || hasUserEditedRef.current) return;
        if (cloudDraft.savedAtMs > currentSavedAtRef.current) {
          const curOrn = latestSnapshotRef.current.project.ornaments;
          const mergedDraft: StudioWorkspaceSnapshot =
            !cloudDraft.project.ornaments.watermarkLogoUrl && curOrn.watermarkLogoUrl
              ? {
                  ...cloudDraft,
                  project: {
                    ...cloudDraft.project,
                    ornaments: {
                      ...cloudDraft.project.ornaments,
                      watermarkLogoUrl: curOrn.watermarkLogoUrl,
                      watermarkLogoName: curOrn.watermarkLogoName,
                      watermarkLogoPosition: curOrn.watermarkLogoPosition,
                      watermarkLogoOpacity: curOrn.watermarkLogoOpacity,
                      watermarkLogoScale: curOrn.watermarkLogoScale,
                    },
                  },
                }
              : cloudDraft;
          applyRestoredSnapshot(mergedDraft);
          saveLocalStudioDraft(uid, mergedDraft, fallbackProjectRef.current!);
        }
      })
      .catch(() => {
        // Non-fatal: localStorage draft remains authoritative offline/before verification
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser?.uid]);

  // Autosave Studio edits to localStorage (250ms debounce) & Firestore cloud draft (2.5s debounce)
  useEffect(() => {
    const sig = buildStateSignature(
      project,
      activeSection,
      inspectorTab,
      activeSlideIndex,
      selectedExportFormats,
      exportQualityScale,
      exportCodecPref
    );
    if (sig === lastPersistedSignatureRef.current) return;

    lastPersistedSignatureRef.current = sig;
    hasUserEditedRef.current = true;
    const now = Date.now();
    currentSavedAtRef.current = now;
    const snapshot: StudioWorkspaceSnapshot = {
      version: 1,
      savedAtMs: now,
      project,
      activeSection,
      inspectorTab,
      activeSlideIndex,
      selectedExportFormats,
      exportQualityScale,
      exportCodecPref,
    };
    latestSnapshotRef.current = snapshot;
    pendingCloudSyncRef.current = true;

    const uid = firebaseUser?.uid || null;
    const localTimer = window.setTimeout(() => {
      saveLocalStudioDraft(uid, snapshot, fallbackProjectRef.current!);
    }, 250);

    let cloudTimer: number | null = null;
    if (firebaseUser?.uid && firebaseUser.emailVerified) {
      const targetUser = firebaseUser;
      cloudTimer = window.setTimeout(() => {
        pendingCloudSyncRef.current = false;
        void saveCloudStudioDraft(targetUser, snapshot, fallbackProjectRef.current!).catch(() => {
          // Non-fatal background cloud sync
        });
      }, 2500);
    }

    return () => {
      window.clearTimeout(localTimer);
      if (cloudTimer !== null) window.clearTimeout(cloudTimer);
    };
  }, [
    project,
    activeSection,
    inspectorTab,
    activeSlideIndex,
    selectedExportFormats,
    exportQualityScale,
    exportCodecPref,
    firebaseUser,
  ]);

  // Synchronous flush on tab sleep, hide, idle discard, or unload
  useEffect(() => {
    const flushNow = () => {
      if (!hasUserEditedRef.current) return;
      const uid = firebaseUserRef.current?.uid || null;
      saveLocalStudioDraft(uid, latestSnapshotRef.current, fallbackProjectRef.current!);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushNow();
        const user = firebaseUserRef.current;
        if (pendingCloudSyncRef.current && user?.uid && user.emailVerified) {
          pendingCloudSyncRef.current = false;
          void saveCloudStudioDraft(user, latestSnapshotRef.current, fallbackProjectRef.current!).catch(
            () => {}
          );
        }
      }
    };
    window.addEventListener('pagehide', flushNow);
    window.addEventListener('beforeunload', flushNow);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushNow);
      window.removeEventListener('beforeunload', flushNow);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const clearRouteTimers = () => {
    routeTimersRef.current.forEach((id) => window.clearTimeout(id));
    routeTimersRef.current = [];
    stopLogoIntroSfx();
  };

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname, activeSection]);

  useEffect(() => {
    if (!prefersReducedMotion) {
      const t1 = window.setTimeout(() => {
        setCurtainPhase('uncover');
      }, 1100);
      const t2 = window.setTimeout(() => {
        setCurtainPhase('idle');
      }, 1480);
      routeTimersRef.current = [t1, t2];
    }
    return () => {
      clearRouteTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animateToRoute = (targetPath: string, direction?: 'forward' | 'back') => {
    if (location.pathname === targetPath) return;
    clearRouteTimers();

    const resolvedDirection: 'forward' | 'back' =
      direction ?? (targetPath === '/' && location.pathname !== '/' ? 'back' : 'forward');

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setEnteredViaCurtain(false);
      setCurtainPhase('idle');
      navigate(targetPath);
      return;
    }

    setCurtainDirection(resolvedDirection);
    setEnteredViaCurtain(true);
    setCurtainId((id) => id + 1);
    setCurtainPhase('cover');
    playLogoIntroSfx(1.65);

    const t1 = window.setTimeout(() => {
      setCurtainPhase('hold');
      navigate(targetPath);
      window.scrollTo({ top: 0 });
    }, 320);

    const t2 = window.setTimeout(() => {
      setCurtainPhase('uncover');
    }, 1240);

    const t3 = window.setTimeout(() => {
      setCurtainPhase('idle');
    }, 1600);

    routeTimersRef.current = [t1, t2, t3];
  };

  const handleEnterStudio = (section: AppSection = 'studio') => {
    if (!canAccessStudio) {
      pendingPostAuthRef.current = { type: 'enter-studio', section };
      openLoginModal('login');
      return;
    }
    setActiveSection(section);
    if (section === 'studio') {
      setInspectorTab('size');
    }
    animateToRoute('/studio', 'forward');
  };

  const handleApplyPresetFromHome = (preset: StudioPreset) => {
    if (!canAccessStudio) {
      pendingPostAuthRef.current = { type: 'apply-preset', preset };
      openLoginModal('login');
      return;
    }
    animateToRoute('/studio', 'forward');
    void handleApplyPreset(preset);
  };

  const handleCompleteModalAuth = () => {
    const pending = pendingPostAuthRef.current;
    pendingPostAuthRef.current = null;
    if (!pending) return;
    if (pending.type === 'enter-studio') {
      setActiveSection(pending.section);
      if (pending.section === 'studio') {
        setInspectorTab('size');
      }
      animateToRoute('/studio', 'forward');
    } else if (pending.type === 'apply-preset') {
      animateToRoute('/studio', 'forward');
      void handleApplyPreset(pending.preset);
    }
  };

  const handleContinueAsGuestFromModal = () => {
    enterGuestMode();
    if (pendingPostAuthRef.current) {
      handleCompleteModalAuth();
      return;
    }
    if (location.pathname !== '/studio') {
      setActiveSection('studio');
      setInspectorTab('size');
      animateToRoute('/studio', 'forward');
    }
  };

  const studioWorkspace = (
    <div
      dir={isRtlLanguage(language) ? 'rtl' : 'ltr'}
      className="min-h-screen lg:h-screen w-full flex flex-col bg-[#F4F5F7] dark:bg-[#0D0F14] text-slate-900 dark:text-zinc-100 overflow-x-hidden lg:overflow-hidden"
    >
      <a
        href="#studio-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[120] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#C9963B] focus:text-[#0D0F14] focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        {t.skipToContent}
      </a>
      <StudioHeader
        activeSection={activeSection}
        onNavigate={setActiveSection}
        onGoHome={() => animateToRoute('/', 'back')}
        onQuickExport={() => {
          if (!canAccessStudio) {
            openLoginModal('login');
            return;
          }
          setActiveSection('export');
        }}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenLogin={() => openLoginModal('login')}
        onSignOut={handleSignOut}
        currentUser={currentUser}
        isGuestMode={isGuestMode}
        isExporting={isExporting}
        isSettingsOpen={isSettingsOpen}
        resultCount={exportResults.length}
        enteredViaCurtain={enteredViaCurtain}
        language={language}
        t={t}
      />

      {/* Compact Mobile & Tablet Navigation (< lg) */}
      {canAccessStudio && (
        <nav
          aria-label="Mobile sections"
          className="flex lg:hidden border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151C] shrink-0 overflow-x-auto"
        >
          {(
            [
              { id: 'studio', label: t.navStudio },
              { id: 'quran', label: t.navQuran },
              { id: 'templates', label: t.navTemplates },
              {
                id: 'export',
                label:
                  exportResults.length > 0
                    ? `${t.navExport} (${exportResults.length})`
                    : t.navExport,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`flex-1 py-2.5 px-3 text-xs font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeSection === item.id
                  ? 'border-[#B8862D] dark:border-[#D4A853] text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-500 dark:text-zinc-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}

      {/* Main Content Area — Sign in or continue as guest */}
      <div id="studio-main-content" className="flex-1 min-h-0 flex flex-col bayan-studio-stage-enter">
      {authLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />
        </div>
      ) : !canAccessStudio ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-8 text-center shadow-xl space-y-5">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#C9963B]/15 dark:bg-[#D4A853]/15 border border-[#C9963B]/30 dark:border-[#D4A853]/30 flex items-center justify-center text-[#B8862D] dark:text-[#D4A853]">
              <Lock className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                {t.protectedWorkspaceTitle}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
                {t.protectedWorkspaceDesc}
              </p>
            </div>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => openLoginModal('login')}
                className="bayan-cta-anticipation w-full py-2.5 px-4 rounded-xl bg-[#C9963B] hover:bg-[#B5832E] dark:bg-[#D4A853] dark:hover:bg-[#E0B96B] text-white dark:text-[#0D0F14] text-sm font-semibold shadow-sm transition-colors"
              >
                {t.protectedWorkspaceCta}
              </button>
              <button
                type="button"
                onClick={enterGuestMode}
                className="bayan-squash-press w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#171B24] hover:border-[#B8862D] dark:hover:border-[#D4A853] text-slate-800 dark:text-zinc-100 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Compass className="w-4 h-4 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />
                <span>{t.tryAsGuestBtn}</span>
              </button>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed px-2">
                {t.tryAsGuestHint}
              </p>
              <button
                type="button"
                onClick={() => animateToRoute('/', 'back')}
                className="w-full py-2 px-4 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
              >
                {t.backToHomeBtn}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
      {activeSection === 'studio' && (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          <InspectorPanel
            activeTab={inspectorTab}
            onTabChange={setInspectorTab}
            project={project}
            activeSlideIndex={activeSlideIndex}
            language={language}
            onChangeFormat={handleChangeFormat}
            onUpdateBackground={handleUpdateBackground}
            onUpdateTypography={handleUpdateTypography}
            onUpdateOrnaments={handleUpdateOrnaments}
            onUpdateAudio={handleUpdateAudio}
            onChangeReciter={handleChangeReciter}
            onUpdateSlide={handleUpdateSlide}
            onReplaceSlides={handleReplaceSlides}
            onOpenFullQuranBrowser={() => setActiveSection('quran')}
            isSyncingAudio={isSyncingAudio}
            onSyncReciterDurations={() => syncSlidesToAudio(undefined, undefined, undefined, { manual: true })}
            onGoToExport={() => setActiveSection('export')}
            onPreviewAnimation={() => setAnimationPreviewNonce((n) => n + 1)}
            t={t}
          />

          <CanvasStage
            project={project}
            bgImage={bgImage}
            bgVideo={bgVideo}
            bgPosterImage={bgVideoPosterImg}
            watermarkImage={watermarkImage}
            isBgImageLoading={isBgImageLoading}
            isBgVideoLoading={isBgVideoLoading}
            bgVideoError={bgVideoError}
            activeSlideIndex={activeSlideIndex}
            isSyncingAudio={isSyncingAudio}
            language={language}
            onSelectSlideIndex={setActiveSlideIndex}
            onAddCustomSlide={handleAddCustomSlide}
            onDeleteSlide={handleDeleteSlide}
            onUpdateSlideDuration={(idx, dur) =>
              handleUpdateSlide(idx, { durationSec: dur })
            }
            onChangeReciter={handleChangeReciter}
            onSyncReciterDurations={() => syncSlidesToAudio(undefined, undefined, undefined, { manual: true })}
            animationPreviewNonce={animationPreviewNonce}
            t={t}
          />
        </div>
      )}

      {activeSection === 'quran' && (
        <QuranBrowserView
          currentReciterId={project.audio.reciterId}
          onUpdateReciter={handleChangeReciter}
          onSelectVerses={(slides, mode, title) => {
            if (mode === 'replace') {
              handleReplaceSlides(slides, title);
            } else {
              const runId = ++audioSyncRunIdRef.current;
              const expectedReciterId = project.audio.reciterId;
              const audioMode = project.audio.mode;
              const autoFit = project.audio.autoFitDuration;
              const shouldCancel = () => runId !== audioSyncRunIdRef.current;
              setProject((prev) => ({
                ...prev,
                slides: [...prev.slides, ...slides],
              }));
              if (audioMode === 'reciter') {
                if (autoFit) {
                  void syncSlidesToAudio(slides, expectedReciterId, runId);
                } else {
                  void (async () => {
                    const checked = await verifySlidesAudioAvailability(slides, {
                      shouldCancel,
                      maxChecks: 24,
                    });
                    if (shouldCancel()) return;
                    setProject((prev) => {
                      if (prev.audio.reciterId !== expectedReciterId) return prev;
                      const nextSlides = mergeSlidesById(prev.slides, checked, false);
                      return nextSlides === prev.slides ? prev : { ...prev, slides: nextSlides };
                    });
                  })();
                }
              }
            }
            setActiveSection('studio');
            setInspectorTab('quran');
          }}
          language={language}
          t={t}
        />
      )}

      {activeSection === 'templates' && (
        <TemplatesView onApplyPreset={handleApplyPreset} language={language} t={t} />
      )}

      {activeSection === 'export' && (
        <ExportView
          project={project}
          bgImage={bgImage}
          bgVideo={bgVideo}
          bgPosterImage={bgVideoPosterImg}
          watermarkImage={watermarkImage}
          isExporting={isExporting}
          onExportStateChange={setIsExporting}
          selectedFormats={selectedExportFormats}
          onChangeSelectedFormats={setSelectedExportFormats}
          qualityScale={exportQualityScale}
          onChangeQualityScale={setExportQualityScale}
          codecPref={exportCodecPref}
          onChangeCodecPref={setExportCodecPref}
          results={exportResults}
          onAddResult={(res) => setExportResults((prev) => [res, ...prev])}
          onRemoveResult={(idx) =>
            setExportResults((prev) => {
              const removed = prev[idx];
              if (removed?.url?.startsWith('blob:')) {
                URL.revokeObjectURL(removed.url);
              }
              return prev.filter((_, i) => i !== idx);
            })
          }
          language={language}
          t={t}
        />
      )}
        </>
      )}
      </div>

          <SettingsDrawer
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            theme={theme}
            onChangeTheme={setTheme}
            language={language}
            onChangeLanguage={setLanguage}
            autoFitDuration={project.audio.autoFitDuration}
            onToggleAutoFit={(val) => handleUpdateAudio({ autoFitDuration: val })}
            currentUser={currentUser}
            sessionCount={currentUser ? 1 : 0}
            twoFactorEnabled={false}
            onOpenLogin={() => openLoginModal('login')}
            onOpenPrivacy={() => animateToRoute('/privacy', 'forward')}
            onSignOut={handleSignOut}
            onUserUpdated={() => {}}
            onRefreshSession={() => {}}
            t={t}
          />
    </div>
  );

  const openLegalTab = (tab: LegalTabId) => {
    animateToRoute(`/${tab}`, 'forward');
  };

  const homeElement = (
    <HomePage
      language={language}
      onChangeLanguage={setLanguage}
      theme={theme}
      onChangeTheme={setTheme}
      currentUser={currentUser}
      isGuestMode={isGuestMode}
      enteredViaCurtain={enteredViaCurtain}
      onEnterStudio={handleEnterStudio}
      onApplyPresetAndEnter={handleApplyPresetFromHome}
      onOpenLogin={() => openLoginModal('login')}
      onSignOut={handleSignOut}
      onOpenLegal={openLegalTab}
      onOpenCookiePrefs={() => setShowCookieBanner(true)}
    />
  );

  const renderLegalElement = (tab: LegalTabId) => (
    <LegalPage
      activeTab={tab}
      onChangeTab={(nextTab) => navigate(`/${nextTab}`)}
      language={language}
      onChangeLanguage={setLanguage}
      theme={theme}
      onChangeTheme={setTheme}
      enteredViaCurtain={enteredViaCurtain}
      onGoBack={() => animateToRoute('/', 'back')}
      onOpenCookiePrefs={() => setShowCookieBanner(true)}
    />
  );

  const routeKey =
    location.pathname === '/studio'
      ? 'studio'
      : location.pathname === '/privacy' ||
        location.pathname === '/terms' ||
        location.pathname === '/cookies' ||
        location.pathname === '/refund'
      ? 'legal'
      : 'home';

  const isRtl = isRtlLanguage(language);
  const useReverseSweep = isRtl !== (curtainDirection === 'back');
  const curtainAnimClass =
    curtainPhase === 'cover'
      ? useReverseSweep
        ? 'bayan-curtain-cover-ltr'
        : 'bayan-curtain-cover-rtl'
      : curtainPhase === 'uncover'
      ? useReverseSweep
        ? 'bayan-curtain-uncover-ltr pointer-events-none'
        : 'bayan-curtain-uncover-rtl pointer-events-none'
      : 'translate-x-0';

  return (
    <div className="min-h-screen w-full bg-[#F4F5F7] dark:bg-[#0D0F14]">
      <div key={routeKey}>
        <Routes>
          <Route path="/" element={homeElement} />
          <Route path="/studio" element={studioWorkspace} />
          <Route path="/privacy" element={renderLegalElement('privacy')} />
          <Route path="/terms" element={renderLegalElement('terms')} />
          <Route path="/cookies" element={renderLegalElement('cookies')} />
          <Route path="/refund" element={renderLegalElement('refund')} />
          <Route path="*" element={homeElement} />
        </Routes>
      </div>

      <AuthModal
        isOpen={isLoginModalOpen}
        initialMode={loginModalMode}
        language={language}
        onClose={closeLoginModal}
        onAuthenticated={handleCompleteModalAuth}
        onContinueAsGuest={!currentUser ? handleContinueAsGuestFromModal : undefined}
        t={t}
      />

      <CookieConsentBanner
        visible={showCookieBanner}
        language={language}
        onChoose={handleSaveCookieConsent}
        onOpenCookiePolicy={() => animateToRoute('/cookies', 'forward')}
        onOpenPrivacyPolicy={() => animateToRoute('/privacy', 'forward')}
      />

      <OfflineIndicator />

      {curtainPhase !== 'idle' && (
        <div
          aria-hidden="true"
          className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#F4F5F7] shadow-[0_0_72px_rgba(15,23,42,0.18)] dark:bg-[#181C24] dark:shadow-[0_0_72px_rgba(0,0,0,0.75)] ${curtainAnimClass}`}
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,168,83,0.32)_0%,rgba(201,150,59,0.14)_28%,transparent_58%)] dark:bg-[radial-gradient(circle_at_center,rgba(212,168,83,0.14)_0%,transparent_58%)]" />
          <div key={curtainId} className="relative bayan-curtain-logo flex items-center justify-center">
            <BrandLogo
              borderless
              animated="curtain"
              className="w-20 h-20 sm:w-24 sm:h-24"
              alt={t.brandName}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
