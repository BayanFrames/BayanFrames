import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Maximize2,
  Image as ImageIcon,
  BookOpen,
  Type,
  Upload,
  Music,
  Loader2,
  Check,
  Search,
  Clock,
  Wand2,
  Trash2,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Play,
  X,
  Mic,
  Languages,
} from 'lucide-react';
import {
  ArabicFontId,
  AudioConfig,
  BackgroundSettings,
  CitationFormat,
  CitationPosition,
  CitationStyle,
  LayoutTemplateId,
  MotionMode,
  OrnamentSettings,
  QuranSlide,
  StudioProject,
  TextAnimationId,
  TranslationFontId,
  TypographySettings,
  BayanBadgeMode,
  BayanBadgeVariant,
  BayanBrandCorner,
  VideoFormatId,
  WatermarkLogoPosition,
} from '../../types';
import { VIDEO_FORMATS } from '../data/formats';
import { INCLUDED_PHOTOS, INCLUDED_VIDEOS, PROCEDURAL_DESIGNS } from '../data/backgrounds';
import {
  BUILTIN_COLLECTION,
  SURAH_INDEX,
  TRANSLATION_EDITIONS,
  analyzeReciterCoverage,
  buildAudioUrl,
  buildReciterSelectOptions,
  fetchSurahVerses,
  formatCitationLabel,
  formatSlideReferenceLabel,
  resolveSlidesAudioForReciter,
} from '../data/quranLibrary';
import { AppLanguage, Translations, getLanguageMeta, isRtlLanguage } from '../data/i18n';
import { getUnloadedVersesCopy } from '../data/unloadedVersesI18n';
import { resolveCitationFontSpec } from '../services/canvasRenderer';
import { ScrollFadeSelect, ScrollFadeSelectOption } from './ScrollFadeSelect';
import {
  SlidingSegmentedControl,
  SmoothToggle,
  useFrequencyGuard,
} from './MotionPrimitives';
import { AyahStepper } from './AyahStepper';
import {
  DesignSwatchPreview,
  LoadedImage,
  LoadingMediaOverlay,
} from './MediaThumbLoader';
import { ColorPickerField } from './ColorPickerField';
import { BufferedNumberInput } from './BufferedNumberInput';
import { BrandLogo } from './BrandLogo';
import {
  preloadImageAsset,
  preloadPosterBatch,
  warmVideoAsset,
  warmVideoPosterAndClip,
} from '../services/mediaPreloader';

export type InspectorTab = 'size' | 'visual' | 'quran' | 'style';

interface InspectorPanelProps {
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  project: StudioProject;
  activeSlideIndex: number;
  language: AppLanguage;
  onChangeFormat: (formatId: VideoFormatId, customW?: number, customH?: number) => void;
  onUpdateBackground: (patch: Partial<BackgroundSettings>) => void;
  onUpdateTypography: (patch: Partial<TypographySettings>) => void;
  onUpdateOrnaments: (patch: Partial<OrnamentSettings>) => void;
  onUpdateAudio: (patch: Partial<AudioConfig>) => void;
  onChangeReciter: (reciterId: string) => void;
  onUpdateSlide: (idx: number, patch: Partial<QuranSlide>) => void;
  onReplaceSlides: (slides: QuranSlide[], title?: string) => void;
  onOpenFullQuranBrowser: () => void;
  isSyncingAudio: boolean;
  onSyncReciterDurations: () => void;
  onGoToExport?: () => void;
  onPreviewAnimation?: () => void;
  t: Translations;
}

const ARABIC_FONTS: { id: ArabicFontId; category: string }[] = [
  { id: 'KFGQPC Uthmanic Script HAFS', category: 'Madinah Mushaf Official' },
  { id: 'Amiri Quran', category: 'Mushaf Script' },
  { id: 'Amiri', category: 'Quranic Naskh' },
  { id: 'Scheherazade New', category: 'Madinah Naskh' },
  { id: 'Noto Naskh Arabic', category: 'Crisp Naskh' },
  { id: 'Alkalami', category: 'Kano / African Qalam' },
  { id: 'Gulzar', category: 'Nastaliq Quranic' },
  { id: 'Katibeh', category: 'Classical Manuscript' },
  { id: 'Lateef', category: 'Nastaliq Naskh' },
  { id: 'Markazi Text', category: 'Editorial Naskh' },
  { id: 'Harmattan', category: 'West African Naskh' },
  { id: 'Mirza', category: 'Elegant Naskh' },
  { id: 'Aref Ruqaa Ink', category: 'Ruqaa Ink Script' },
  { id: 'Aref Ruqaa', category: 'Ruqaa Calligraphy' },
  { id: 'Rakkas', category: 'Ruqaa Display' },
  { id: 'Reem Kufi Fun', category: 'Kufi Decorative' },
  { id: 'Reem Kufi', category: 'Artistic Kufi' },
  { id: 'Kufam', category: 'Contemporary Kufi' },
  { id: 'Noto Kufi Arabic', category: 'Geometric Kufi' },
  { id: 'El Messiri', category: 'Ornamental' },
  { id: 'Cairo', category: 'Modern Sans' },
  { id: 'Tajawal', category: 'Clean Sans' },
  { id: 'IBM Plex Sans Arabic', category: 'Neutral Sans' },
  { id: 'Readex Pro', category: 'Readable Sans' },
  { id: 'Vazirmatn', category: 'Crisp Editorial Sans' },
  { id: 'Changa', category: 'Geometric Display' },
  { id: 'Almarai', category: 'Soft Sans' },
  { id: 'Mada', category: 'Minimal Sans' },
];

const TRANSLATION_FONTS: { id: TranslationFontId; category: string }[] = [
  { id: 'Cormorant Garamond', category: 'Editorial Serif' },
  { id: 'Playfair Display', category: 'Display Serif' },
  { id: 'EB Garamond', category: 'Classical Serif' },
  { id: 'Lora', category: 'Warm Serif' },
  { id: 'Crimson Pro', category: 'Book Serif' },
  { id: 'Merriweather', category: 'Readable Serif' },
  { id: 'Cinzel', category: 'Classical Roman' },
  { id: 'Plus Jakarta Sans', category: 'Clean Sans' },
  { id: 'DM Sans', category: 'Geometric Sans' },
  { id: 'Inter', category: 'Neutral Sans' },
  { id: 'Outfit', category: 'Modern Sans' },
];

const LAYOUT_OPTIONS: { id: LayoutTemplateId; label: string }[] = [
  { id: 'editorial', label: 'Centered Editorial' },
  { id: 'lower-third', label: 'Cinema Lower-Third' },
  { id: 'glass-card', label: 'Framed Glass Card' },
  { id: 'poster', label: 'Calligraphic Poster' },
  { id: 'mihrab-arch', label: 'Mihrab Arch' },
  { id: 'top-focus', label: 'Top Horizon' },
  { id: 'split-band', label: 'Cinema Band' },
  { id: 'side-quote', label: 'Editorial Quote' },
];

const LayoutMiniatureThumb: React.FC<{ id: LayoutTemplateId; accentColor: string }> = ({
  id,
  accentColor,
}) => {
  switch (id) {
    case 'lower-third':
      return (
        <div className="absolute inset-0 flex flex-col justify-end p-1.5">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/85 via-black/45 to-transparent"
          />
          <div className="relative z-10 flex flex-col items-center gap-[3px] pb-0.5">
            <span className="h-[3px] w-10 rounded-full bg-[#F8F5EE]/90" />
            <span className="h-[2px] w-7 rounded-full bg-zinc-400/75" />
          </div>
        </div>
      );
    case 'glass-card':
      return (
        <div className="absolute inset-0 flex items-center justify-center p-1.5">
          <div
            className="w-[78%] h-[76%] rounded-[5px] bg-[#141821]/85 border flex flex-col items-center justify-center gap-[3px]"
            style={{ borderColor: `${accentColor}88` }}
          >
            <span className="h-[3px] w-9 rounded-full bg-[#F8F5EE]/90" />
            <span className="h-[1.5px] w-4 rounded-full" style={{ backgroundColor: accentColor }} />
            <span className="h-[2px] w-7 rounded-full bg-zinc-400/70" />
          </div>
        </div>
      );
    case 'poster':
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-[4px]">
          <div className="flex items-center gap-1">
            <span className="h-px w-4" style={{ backgroundColor: `${accentColor}99` }} />
            <span
              className="w-1 h-1 rotate-45 inline-block"
              style={{ backgroundColor: accentColor }}
            />
            <span className="h-px w-4" style={{ backgroundColor: `${accentColor}99` }} />
          </div>
          <span className="h-[3.5px] w-11 rounded-full bg-[#F8F5EE]/90" />
          <span className="h-[2px] w-7 rounded-full bg-zinc-400/70" />
          <div className="flex items-center gap-1">
            <span className="h-px w-4" style={{ backgroundColor: `${accentColor}99` }} />
            <span
              className="w-1 h-1 rotate-45 inline-block"
              style={{ backgroundColor: accentColor }}
            />
            <span className="h-px w-4" style={{ backgroundColor: `${accentColor}99` }} />
          </div>
        </div>
      );
    case 'mihrab-arch':
      return (
        <div className="absolute inset-0 flex items-center justify-center">
          <svg
            viewBox="0 0 80 44"
            className="w-full h-full"
            aria-hidden="true"
            preserveAspectRatio="xMidYMid meet"
          >
            <path
              d="M21 20 C21 10, 32 7, 40 4 C48 7, 59 10, 59 20 L59 38 Q59 40 57 40 L23 40 Q21 40 21 38 Z"
              fill="rgba(16, 20, 30, 0.85)"
              stroke={accentColor}
              strokeOpacity="0.8"
              strokeWidth="1.2"
            />
            <path
              d="M24 21 C24 12.5, 33 9.8, 40 7.5 C47 9.8, 56 12.5, 56 21 L56 37 L24 37 Z"
              fill="none"
              stroke={accentColor}
              strokeOpacity="0.32"
              strokeWidth="0.7"
            />
            <rect x="29" y="21" width="22" height="3" rx="1.5" fill="rgba(248,245,238,0.9)" />
            <rect x="33" y="27" width="14" height="2" rx="1" fill="rgba(161,161,170,0.75)" />
          </svg>
        </div>
      );
    case 'top-focus':
      return (
        <div className="absolute inset-0 flex flex-col justify-start p-1.5">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-black/85 via-black/45 to-transparent"
          />
          <div className="relative z-10 flex flex-col items-center gap-[3px] pt-0.5">
            <span className="h-[3px] w-10 rounded-full bg-[#F8F5EE]/90" />
            <span className="h-[2px] w-7 rounded-full bg-zinc-400/75" />
          </div>
        </div>
      );
    case 'split-band':
      return (
        <div className="absolute inset-0 flex items-center">
          <div
            className="w-full py-2 bg-[#141821]/85 border-y flex flex-col items-center gap-[3px]"
            style={{ borderColor: `${accentColor}88` }}
          >
            <span className="h-[3px] w-11 rounded-full bg-[#F8F5EE]/90" />
            <span className="h-[2px] w-7 rounded-full bg-zinc-400/75" />
          </div>
        </div>
      );
    case 'side-quote':
      return (
        <div className="absolute inset-0 flex items-center justify-end pr-3.5 gap-2">
          <div className="flex flex-col items-end gap-[3px]">
            <span className="h-[3px] w-10 rounded-full bg-[#F8F5EE]/90" />
            <span className="h-[1.5px] w-5 rounded-full" style={{ backgroundColor: `${accentColor}bb` }} />
            <span className="h-[2px] w-7 rounded-full bg-zinc-400/75" />
          </div>
          <span
            className="w-[2.5px] h-6 rounded-full shrink-0"
            style={{ backgroundColor: accentColor }}
          />
        </div>
      );
    case 'editorial':
    default:
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-[3.5px]">
          <span className="h-[3px] w-11 rounded-full bg-[#F8F5EE]/90" />
          <span className="h-[1.5px] w-4 rounded-full" style={{ backgroundColor: `${accentColor}bb` }} />
          <span className="h-[2px] w-8 rounded-full bg-zinc-400/75" />
        </div>
      );
  }
};

const ANIMATION_OPTIONS: { id: TextAnimationId; label: string }[] = [
  { id: 'fade-float', label: 'Fade & Float' },
  { id: 'crossfade', label: 'Crossfade' },
  { id: 'slide-up', label: 'Slide Up' },
  { id: 'slide-down', label: 'Descend' },
  { id: 'scale-bloom', label: 'Soft Zoom' },
  { id: 'curtain-up', label: 'Line Reveal' },
  { id: 'type-glow', label: 'Calm Glow' },
  { id: 'static', label: 'Static' },
];

const MOTION_OPTIONS: { id: MotionMode; label: string }[] = [
  { id: 'zoom-in', label: 'Slow Zoom In' },
  { id: 'zoom-out', label: 'Slow Zoom Out' },
  { id: 'drift', label: 'Horizontal Drift' },
  { id: 'static', label: 'Static' },
];

const TEXT_SWATCHES = ['#F8F5EE', '#FFFFFF', '#E5E7EB', '#1E1D1A'];
const TEXT_MODAL_SWATCHES = [
  '#F8F5EE',
  '#FFFFFF',
  '#E5E7EB',
  '#1E1D1A',
  '#D4A853',
  '#EFE6D5',
  '#BAE6FD',
  '#A7F3D0',
];
const ACCENT_SWATCHES = ['#D4A853', '#E4B76B', '#8C6826', '#7DD3FC', '#A7F3D0'];
const ACCENT_MODAL_SWATCHES = [
  '#D4A853',
  '#E4B76B',
  '#8C6826',
  '#7DD3FC',
  '#A7F3D0',
  '#F8F5EE',
  '#F9A8D4',
  '#C4B5FD',
];

async function sniffMediaKind(file: File): Promise<'image' | 'video' | null> {
  try {
    const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    if (header.length < 4) return null;

    const isAscii = (offset: number, text: string) =>
      text.split('').every((ch, idx) => header[offset + idx] === ch.charCodeAt(0));

    // Images: JPEG, PNG, GIF, WebP
    if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) return 'image';
    if (header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47) return 'image';
    if (isAscii(0, 'GIF8')) return 'image';
    if (header.length >= 12 && isAscii(0, 'RIFF') && isAscii(8, 'WEBP')) return 'image';

    // Videos: MP4/MOV ('ftyp'), WebM (EBML)
    if (header.length >= 8 && isAscii(4, 'ftyp')) return 'video';
    if (header[0] === 0x1a && header[1] === 0x45 && header[2] === 0xdf && header[3] === 0xa3) return 'video';

    return null;
  } catch {
    return null;
  }
}

async function isValidAudioMagicBytes(file: File): Promise<boolean> {
  try {
    const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    if (header.length < 4) return false;
    const isAscii = (offset: number, text: string) =>
      text.split('').every((ch, idx) => header[offset + idx] === ch.charCodeAt(0));

    if (isAscii(0, 'ID3')) return true; // MP3 with ID3 tag
    if (header[0] === 0xff && (header[1] & 0xe0) === 0xe0) return true; // MP3 / ADTS AAC frame sync
    if (header.length >= 12 && isAscii(0, 'RIFF') && isAscii(8, 'WAVE')) return true; // WAV
    if (isAscii(0, 'OggS')) return true; // OGG
    if (header.length >= 8 && isAscii(4, 'ftyp')) return true; // M4A / MP4 audio
    if (header[0] === 0x1a && header[1] === 0x45 && header[2] === 0xdf && header[3] === 0xa3) return true; // WebM audio
    if (isAscii(0, 'fLaC')) return true; // FLAC
    return false;
  } catch {
    return false;
  }
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  activeTab,
  onTabChange,
  project,
  activeSlideIndex,
  language,
  onChangeFormat,
  onUpdateBackground,
  onUpdateTypography,
  onUpdateOrnaments,
  onUpdateAudio,
  onChangeReciter,
  onUpdateSlide,
  onReplaceSlides,
  onOpenFullQuranBrowser,
  isSyncingAudio,
  onSyncReciterDurations,
  onGoToExport,
  onPreviewAnimation,
  t,
}) => {
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const resolveDefaultEdition = (lang: AppLanguage) => {
    const candidate = getLanguageMeta(lang).defaultQuranEditionId;
    return TRANSLATION_EDITIONS.some((ed) => ed.id === candidate) ? candidate : 'en.sahih';
  };
  const [quranSubMode, setQuranSubMode] = useState<'website' | 'custom'>('website');
  const [selectedSurah, setSelectedSurah] = useState(1);
  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(7);
  const manualTranslationRef = useRef(false);
  const [translationEd, setTranslationEd] = useState(() => resolveDefaultEdition(language));
  const [isLoadingVerses, setIsLoadingVerses] = useState(false);
  const [loadStatus, setLoadStatus] = useState<string | null>(null);
  const [hasUnloadedSelection, setHasUnloadedSelection] = useState(false);
  const [lastLoadedKey, setLastLoadedKey] = useState<string | null>(null);
  const [showUnloadPrompt, setShowUnloadPrompt] = useState(false);
  const [pendingTabTarget, setPendingTabTarget] = useState<InspectorTab | null>(null);
  const currentQuranKey = `${selectedSurah}:${fromAyah}:${toAyah}:${translationEd}`;
  const unloadCopy = useMemo(() => getUnloadedVersesCopy(language), [language]);
  const SKIP_HOLD_MS = 1100;
  const [skipHoldProgress, setSkipHoldProgress] = useState(0);
  const [isHoldingSkip, setIsHoldingSkip] = useState(false);
  const skipHoldRafRef = useRef<number | null>(null);
  const skipHoldStartRef = useRef<number | null>(null);
  const skipHoldTriggeredRef = useRef(false);
  const [mediaUploadError, setMediaUploadError] = useState<string | null>(null);
  const [audioUploadError, setAudioUploadError] = useState<string | null>(null);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const [loadingThumbVideos, setLoadingThumbVideos] = useState<Record<string, boolean>>({});
  const [visualFilter, setVisualFilter] = useState<'all' | 'video' | 'photo' | 'design'>('all');
  const [visualSearch, setVisualSearch] = useState('');
  const [hoveredVideoId, setHoveredVideoId] = useState<string | null>(null);
  const [activatingDesignId, setActivatingDesignId] = useState<string | null>(null);
  const designAnimTimerRef = useRef<number | null>(null);
  const contentScrollRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!manualTranslationRef.current) {
      setTranslationEd(resolveDefaultEdition(language));
    }
  }, [language]);
  useEffect(() => {
    if (activeTab !== 'visual') return;
    preloadPosterBatch(INCLUDED_VIDEOS.map((v) => v.poster), 8);
    if (project.background.kind === 'video' && project.background.videoId) {
      const activeVid = INCLUDED_VIDEOS.find((v) => v.id === project.background.videoId);
      if (activeVid) warmVideoAsset(activeVid.src, true);
    }
  }, [activeTab, project.background.kind, project.background.videoId]);

  useEffect(() => {
    return () => {
      if (designAnimTimerRef.current) {
        window.clearTimeout(designAnimTimerRef.current);
      }
    };
  }, []);
  const { isRapidRepeat: isRapidTabSwitch, recordAction: recordTabSwitch } = useFrequencyGuard(700);

  const stepConfig = useMemo((): {
    stepNumber: number;
    nextTab: InspectorTab | null;
    label: string;
  } => {
    switch (activeTab) {
      case 'size':
        return { stepNumber: 1, nextTab: 'visual', label: t.doneNextVisual };
      case 'visual':
        return { stepNumber: 2, nextTab: 'quran', label: t.doneNextQuran };
      case 'quran':
        return { stepNumber: 3, nextTab: 'style', label: t.doneNextStyle };
      case 'style':
      default:
        return { stepNumber: 4, nextTab: null, label: t.doneGoToExport };
    }
  }, [activeTab, t.doneNextVisual, t.doneNextQuran, t.doneNextStyle, t.doneGoToExport]);

  const cancelSkipHold = () => {
    if (skipHoldRafRef.current !== null) {
      window.cancelAnimationFrame(skipHoldRafRef.current);
      skipHoldRafRef.current = null;
    }
    skipHoldStartRef.current = null;
    skipHoldTriggeredRef.current = false;
    setIsHoldingSkip(false);
    setSkipHoldProgress(0);
  };

  useEffect(() => {
    if (!showUnloadPrompt) {
      cancelSkipHold();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoadingVerses) {
        cancelSkipHold();
        setShowUnloadPrompt(false);
        setPendingTabTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      cancelSkipHold();
    };
  }, [showUnloadPrompt, isLoadingVerses]);

  const requestTabChange = (targetTab: InspectorTab, scrollToTop = false) => {
    const shouldPromptUnloaded =
      activeTab === 'quran' &&
      targetTab === 'style' &&
      quranSubMode === 'website' &&
      hasUnloadedSelection &&
      currentQuranKey !== lastLoadedKey &&
      !isLoadingVerses;

    if (shouldPromptUnloaded) {
      setPendingTabTarget(targetTab);
      setShowUnloadPrompt(true);
      return;
    }

    recordTabSwitch();
    onTabChange(targetTab);
    if (scrollToTop) {
      contentScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDoneStep = () => {
    if (stepConfig.nextTab) {
      requestTabChange(stepConfig.nextTab, true);
    } else {
      onGoToExport?.();
    }
  };

  const normalizedVisualQuery = visualSearch.trim().toLowerCase();
  const filteredVideos = useMemo(
    () =>
      INCLUDED_VIDEOS.filter(
        (v) =>
          !normalizedVisualQuery ||
          v.name.toLowerCase().includes(normalizedVisualQuery) ||
          v.mood.toLowerCase().includes(normalizedVisualQuery) ||
          v.id.toLowerCase().includes(normalizedVisualQuery)
      ),
    [normalizedVisualQuery]
  );
  const filteredPhotos = useMemo(
    () =>
      INCLUDED_PHOTOS.filter(
        (p) =>
          !normalizedVisualQuery ||
          p.name.toLowerCase().includes(normalizedVisualQuery) ||
          p.mood.toLowerCase().includes(normalizedVisualQuery) ||
          p.id.toLowerCase().includes(normalizedVisualQuery)
      ),
    [normalizedVisualQuery]
  );
  const filteredDesigns = useMemo(
    () =>
      PROCEDURAL_DESIGNS.filter(
        (d) =>
          !normalizedVisualQuery ||
          d.name.toLowerCase().includes(normalizedVisualQuery) ||
          d.description.toLowerCase().includes(normalizedVisualQuery) ||
          d.id.toLowerCase().includes(normalizedVisualQuery)
      ),
    [normalizedVisualQuery]
  );

  const activeSlide = project.slides[activeSlideIndex] || project.slides[0];
  const currentSurahMeta =
    SURAH_INDEX.find((s) => s.number === selectedSurah) || SURAH_INDEX[0];

  const surahOptions = useMemo<ScrollFadeSelectOption[]>(
    () =>
      SURAH_INDEX.map((s) => ({
        value: String(s.number),
        label: `${s.number}. ${s.englishName}`,
        arabicLabel: s.name,
        badge: `${s.numberOfAyahs}`,
        description: `${s.englishNameTranslation} · ${s.revelationType}`,
        searchText: `${s.number} ${s.englishName} ${s.englishNameTranslation} ${s.name}`,
      })),
    []
  );

  const reciterOptions = useMemo<ScrollFadeSelectOption[]>(
    () => buildReciterSelectOptions(),
    []
  );

  const recitationCoverage = useMemo(
    () =>
      analyzeReciterCoverage(
        project.slides,
        project.audio.reciterId,
        project.audio.mode
      ),
    [project.slides, project.audio.reciterId, project.audio.mode]
  );

  const translationOptions = useMemo<ScrollFadeSelectOption[]>(
    () =>
      TRANSLATION_EDITIONS.map((ed) => ({
        value: ed.id,
        label: ed.name,
        badge: ed.language,
        searchText: `${ed.name} ${ed.language} ${ed.id}`,
      })),
    []
  );

  const arabicFontOptions = useMemo<ScrollFadeSelectOption[]>(
    () =>
      ARABIC_FONTS.map((f) => ({
        value: f.id,
        label: f.id,
        badge: f.category,
        searchText: `${f.id} ${f.category}`,
      })),
    []
  );

  const translationFontOptions = useMemo<ScrollFadeSelectOption[]>(
    () =>
      TRANSLATION_FONTS.map((f) => ({
        value: f.id,
        label: f.id,
        badge: f.category,
        searchText: `${f.id} ${f.category}`,
      })),
    []
  );

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setMediaUploadError(null);
    if (!file) return;

    const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    const allowedVideoTypes = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
    const isAllowedImage =
      allowedImageTypes.has(file.type) ||
      (!file.type && /\.(jpe?g|png|webp|gif)$/i.test(file.name));
    const isAllowedVideo =
      allowedVideoTypes.has(file.type) ||
      (!file.type && /\.(mp4|webm|mov)$/i.test(file.name));

    if (!isAllowedImage && !isAllowedVideo) {
      setMediaUploadError(t.invalidMediaFile);
      return;
    }

    const maxBytes = isAllowedVideo ? 250 * 1024 * 1024 : 50 * 1024 * 1024;
    if (file.size <= 0 || file.size > maxBytes) {
      setMediaUploadError(t.invalidMediaFile);
      return;
    }

    const detected = await sniffMediaKind(file);
    if (!detected || (isAllowedImage && detected !== 'image') || (isAllowedVideo && detected !== 'video')) {
      setMediaUploadError(t.invalidMediaFile);
      return;
    }

    if (project.background.customMediaUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(project.background.customMediaUrl);
    }

    const url = URL.createObjectURL(file);
    const safeName = file.name.replace(/[\u0000-\u001F\u007F<>:"/\\|?*]/g, '').slice(0, 120);
    onUpdateBackground({
      kind: detected === 'video' ? 'custom-video' : 'custom-image',
      customMediaUrl: url,
      customMediaName: safeName || 'custom-media',
      ...(detected === 'video' ? { motion: 'static' as const } : {}),
    });
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setAudioUploadError(null);
    if (!file) return;

    const allowedAudioTypes = new Set([
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/x-wav',
      'audio/mp4',
      'audio/x-m4a',
      'audio/ogg',
      'audio/webm',
      'audio/aac',
    ]);
    if (!allowedAudioTypes.has(file.type) && !/\.(mp3|wav|m4a|ogg|aac|webm)$/i.test(file.name)) {
      setAudioUploadError(t.invalidMediaFile);
      return;
    }
    if (file.size <= 0 || file.size > 250 * 1024 * 1024) {
      setAudioUploadError(t.invalidMediaFile);
      return;
    }

    const validAudio = await isValidAudioMagicBytes(file);
    if (!validAudio) {
      setAudioUploadError(t.invalidMediaFile);
      return;
    }

    if (project.audio.customAudioUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(project.audio.customAudioUrl);
    }

    const url = URL.createObjectURL(file);
    const safeName = file.name.replace(/[\u0000-\u001F\u007F<>:"/\\|?*]/g, '').slice(0, 120);
    onUpdateAudio({
      mode: 'custom',
      customAudioUrl: url,
      customAudioName: safeName || 'custom-audio',
    });
  };

  const handleWatermarkLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setLogoUploadError(null);
    if (!file) return;

    const isSvg =
      file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);
    const allowedRasterTypes = new Set([
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/gif',
    ]);
    const isRaster =
      allowedRasterTypes.has(file.type) ||
      /\.(png|jpe?g|webp|gif)$/i.test(file.name);

    if (!isSvg && !isRaster) {
      setLogoUploadError('Please upload a PNG, WebP, JPEG, GIF, or SVG logo.');
      return;
    }

    if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
      setLogoUploadError('Logo file must be under 10 MB.');
      return;
    }

    if (!isSvg) {
      const detected = await sniffMediaKind(file);
      if (detected !== 'image') {
        setLogoUploadError(t.invalidMediaFile);
        return;
      }
    }

    const tempBlobUrl = URL.createObjectURL(file);
    try {
      const loadedImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Could not decode logo image.'));
        img.src = tempBlobUrl;
      });

      const naturalW = Math.max(1, loadedImg.naturalWidth || 512);
      const naturalH = Math.max(1, loadedImg.naturalHeight || 512);
      const maxSide = 512;
      const scaleRatio = Math.min(1, maxSide / Math.max(naturalW, naturalH));
      const targetW = Math.max(1, Math.round(naturalW * scaleRatio));
      const targetH = Math.max(1, Math.round(naturalH * scaleRatio));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setLogoUploadError('Unable to process logo image in this browser.');
        return;
      }
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(loadedImg, 0, 0, targetW, targetH);

      let dataUrl = canvas.toDataURL('image/png');
      if (dataUrl.length > 350_000) {
        dataUrl = canvas.toDataURL('image/webp', 0.9);
      }
      if (dataUrl.length > 380_000) {
        dataUrl = canvas.toDataURL('image/webp', 0.72);
      }
      if (dataUrl.length > 380_000) {
        setLogoUploadError('Logo image is too large to embed cleanly. Try a simpler PNG/SVG.');
        return;
      }

      const safeName = file.name.replace(/[\u0000-\u001F\u007F<>:"/\\|?*]/g, '').slice(0, 80);
      onUpdateOrnaments({
        watermarkLogoUrl: dataUrl,
        watermarkLogoName: safeName || 'creator-logo.png',
        watermarkLogoPosition: project.ornaments.watermarkLogoPosition || 'bottom-right',
        watermarkLogoOpacity: project.ornaments.watermarkLogoOpacity ?? 0.45,
        watermarkLogoScale: project.ornaments.watermarkLogoScale ?? 0.12,
      });
    } catch {
      setLogoUploadError(t.invalidMediaFile);
    } finally {
      URL.revokeObjectURL(tempBlobUrl);
    }
  };

  const handleLoadFromWebsite = async (): Promise<boolean> => {
    setIsLoadingVerses(true);
    setLoadStatus(null);
    const keySnapshot = currentQuranKey;
    try {
      const { slides, source } = await fetchSurahVerses(
        selectedSurah,
        fromAyah,
        toAyah,
        translationEd,
        project.audio.reciterId
      );
      onReplaceSlides(slides, `Surah ${currentSurahMeta.englishName}`);
      setLastLoadedKey(keySnapshot);
      setHasUnloadedSelection(false);
      setLoadStatus(
        source === 'live'
          ? unloadCopy.loadedWithAudio.replace('{n}', String(slides.length))
          : unloadCopy.loadedFromBuiltin.replace('{n}', String(slides.length))
      );
      return true;
    } catch (err: any) {
      setLoadStatus(err?.message || unloadCopy.unableToFetch);
      return false;
    } finally {
      setIsLoadingVerses(false);
    }
  };

  const handleLoadAndContinue = async () => {
    cancelSkipHold();
    const target = pendingTabTarget || 'style';
    const loaded = await handleLoadFromWebsite();
    setShowUnloadPrompt(false);
    setPendingTabTarget(null);
    if (loaded) {
      recordTabSwitch();
      onTabChange(target);
      contentScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSkipUnloadPrompt = () => {
    cancelSkipHold();
    const target = pendingTabTarget || 'style';
    setShowUnloadPrompt(false);
    setPendingTabTarget(null);
    recordTabSwitch();
    onTabChange(target);
    contentScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startSkipHold = () => {
    if (isLoadingVerses || skipHoldRafRef.current !== null) return;
    skipHoldTriggeredRef.current = false;
    skipHoldStartRef.current = performance.now();
    setIsHoldingSkip(true);

    const tick = (now: number) => {
      if (skipHoldStartRef.current === null) return;
      const elapsed = now - skipHoldStartRef.current;
      const nextProgress = Math.min(1, elapsed / SKIP_HOLD_MS);
      setSkipHoldProgress(nextProgress);

      if (nextProgress >= 1) {
        skipHoldRafRef.current = null;
        skipHoldStartRef.current = null;
        if (!skipHoldTriggeredRef.current) {
          skipHoldTriggeredRef.current = true;
          setIsHoldingSkip(false);
          handleSkipUnloadPrompt();
        }
        return;
      }
      skipHoldRafRef.current = window.requestAnimationFrame(tick);
    };

    skipHoldRafRef.current = window.requestAnimationFrame(tick);
  };

  const handleQuickCollection = async (collectionId: string) => {
    const col = BUILTIN_COLLECTION.find((c) => c.id === collectionId);
    if (!col || isLoadingVerses) return;
    setIsLoadingVerses(true);
    setLoadStatus(null);
    try {
      const surahMeta = SURAH_INDEX.find(
        (s) => s.number === col.verses[0]?.surahNumber
      );
      const rawSlides: QuranSlide[] = col.verses.map((v, idx) => ({
        id: `${col.id}-${v.ayahNumber}-${Date.now()}-${idx}`,
        surahNumber: v.surahNumber,
        surahNameArabic: surahMeta?.name,
        surahNameEnglish: surahMeta?.englishName,
        ayahNumber: v.ayahNumber,
        arabicText: v.arabicText,
        translationText: v.translationText,
        referenceLabel: formatSlideReferenceLabel(
          surahMeta?.englishName || 'Quran',
          v.surahNumber,
          v.ayahNumber,
          v.arabicText
        ),
        durationSec: Math.max(4, Math.min(28, Math.round(v.arabicText.split(/\s+/).length * 0.65 + 2.5))),
        audioUrl: buildAudioUrl(v.globalAyahNumber, project.audio.reciterId, v.surahNumber, v.ayahNumber),
      }));
      const slides = await resolveSlidesAudioForReciter(rawSlides, project.audio.reciterId);
      onReplaceSlides(slides, col.title);
      setHasUnloadedSelection(false);
      setLoadStatus(unloadCopy.loadedCollection.replace('{title}', col.title));
    } catch (err: any) {
      setLoadStatus(err?.message || 'Unable to load collection.');
    } finally {
      setIsLoadingVerses(false);
    }
  };

  const inputBase =
    'w-full rounded-md bg-slate-50 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/15 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white';
  const selectBase =
    'w-full rounded-md bg-slate-50 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/15 px-2.5 py-2 text-xs text-slate-900 dark:text-white';
  const cardBase =
    'p-3 rounded-lg bg-slate-50 dark:bg-[#161922] border border-slate-200 dark:border-white/10';

  return (
    <aside className="w-full lg:w-[360px] shrink-0 border-b lg:border-b-0 lg:border-e border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151C] flex flex-col min-h-[260px] max-h-[52vh] lg:min-h-0 lg:max-h-none">
      {/* 4 Inspector Tabs */}
      <div className="grid grid-cols-4 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0F1218] shrink-0">
        {(
          [
            { id: 'size', label: t.tabSize, icon: Maximize2 },
            { id: 'visual', label: t.tabVisual, icon: ImageIcon },
            { id: 'quran', label: t.tabQuran, icon: BookOpen },
            { id: 'style', label: t.tabStyle, icon: Type },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                requestTabChange(tab.id);
              }}
              className={`bayan-squash-press py-2.5 sm:py-3 px-1 sm:px-2 flex flex-col items-center gap-1 text-[11px] sm:text-xs font-medium border-b-2 min-w-0 ${
                active
                  ? 'border-[#B8862D] dark:border-[#D4A853] text-slate-900 dark:text-white bg-white dark:bg-[#151923]'
                  : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-full">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Inspector Content */}
      <div ref={contentScrollRef} className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === 'size' && (
          <div key="tab-size" className={`space-y-4 ${isRapidTabSwitch ? '' : 'bayan-mode-enter'}`}>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.sizeHeading}
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                {t.sizeDesc}
              </p>
            </div>

            <div className="space-y-2">
              {VIDEO_FORMATS.map((fmt) => {
                const selected = project.formatId === fmt.id;
                const isFlagship = fmt.id === 'reels-tiktok-shorts';
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => onChangeFormat(fmt.id)}
                    className={`bayan-squash-press w-full p-3 rounded-lg border text-start flex items-center justify-between gap-3 ${
                      selected
                        ? 'bg-[#C9963B]/10 dark:bg-[#1B202C] border-[#B8862D] dark:border-[#D4A853] text-slate-900 dark:text-white shadow-sm'
                        : isFlagship
                        ? 'bg-slate-50 dark:bg-[#161922] border-[#C9963B]/40 dark:border-[#D4A853]/35 text-slate-800 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853]'
                        : 'bg-slate-50 dark:bg-[#161922] border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-white/25'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate flex items-center gap-2">
                        <span className="truncate">{fmt.name}</span>
                        {isFlagship && (
                          <span className="text-[10px] font-medium text-[#B8862D] dark:text-[#D4A853] shrink-0">
                            · {t.recommendedBadge}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 truncate">
                        {fmt.platforms}
                      </div>
                    </div>
                    <div className="text-end shrink-0" dir="ltr">
                      <div className="text-xs font-mono-tabular font-semibold text-[#B8862D] dark:text-[#D4A853]">
                        {fmt.aspectRatioLabel}
                      </div>
                      {fmt.id !== 'custom' && (
                        <div className="text-[11px] font-mono-tabular text-slate-500 dark:text-zinc-400">
                          {fmt.width}×{fmt.height}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {project.formatId === 'custom' && (
              <div className={`${cardBase} space-y-3`}>
                <div className="text-xs font-medium text-slate-800 dark:text-zinc-200">
                  {t.customResLabel}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {t.widthLabel}
                    </span>
                    <BufferedNumberInput
                      min={360}
                      max={3840}
                      step={2}
                      decimals={0}
                      value={project.customWidth}
                      ariaLabel={t.widthLabel}
                      onCommit={(nextW) =>
                        onChangeFormat(
                          'custom',
                          Math.round(nextW / 2) * 2,
                          project.customHeight
                        )
                      }
                      className={`mt-1 font-mono-tabular ${inputBase}`}
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {t.heightLabel}
                    </span>
                    <BufferedNumberInput
                      min={360}
                      max={3840}
                      step={2}
                      decimals={0}
                      value={project.customHeight}
                      ariaLabel={t.heightLabel}
                      onCommit={(nextH) =>
                        onChangeFormat(
                          'custom',
                          project.customWidth,
                          Math.round(nextH / 2) * 2
                        )
                      }
                      className={`mt-1 font-mono-tabular ${inputBase}`}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'visual' && (
          <div key="tab-visual" className={`space-y-5 ${isRapidTabSwitch ? '' : 'bayan-mode-enter'}`}>
            {/* Custom Photo or Video Upload */}
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.customMediaHeading}
              </h2>
              <input
                ref={mediaInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                onChange={handleMediaUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => mediaInputRef.current?.click()}
                className="w-full py-3 px-3 rounded-lg border border-dashed border-slate-300 dark:border-white/20 hover:border-[#B8862D] dark:hover:border-[#D4A853] bg-slate-50 dark:bg-[#161922] text-xs font-medium text-slate-700 dark:text-zinc-200 flex items-center justify-center gap-2 transition-colors"
              >
                <Upload className="w-4 h-4 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />
                <span className="truncate">
                  {project.background.customMediaName
                    ? `${t.uploadedPrefix}: ${project.background.customMediaName}`
                    : t.uploadCustomMedia}
                </span>
              </button>
              {mediaUploadError && (
                <p className="text-[11px] text-red-600 dark:text-red-400">{mediaUploadError}</p>
              )}
            </div>

            {/* Visual Filter & Search */}
            <div className="space-y-2.5">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={visualSearch}
                  onChange={(e) => setVisualSearch(e.target.value)}
                  placeholder={t.searchVisualsPlaceholder}
                  aria-label={t.searchVisualsPlaceholder}
                  className={`${inputBase} ps-8`}
                />
              </div>

              <SlidingSegmentedControl
                value={visualFilter}
                onChange={setVisualFilter}
                ariaLabel={t.tabVisual}
                className="grid p-1 rounded-lg bg-slate-100 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/10"
                buttonClassName="py-1.5 px-1.5 text-[11px] font-medium rounded-md"
                indicatorClassName="bg-white dark:bg-[#1B202C] shadow-sm rounded-md"
                options={[
                  { id: 'all', label: t.visualFilterAll },
                  { id: 'video', label: `${t.visualFilterVideos} (${filteredVideos.length})` },
                  { id: 'photo', label: `${t.visualFilterPhotos} (${filteredPhotos.length})` },
                  { id: 'design', label: `${t.visualFilterDesigns} (${filteredDesigns.length})` },
                ]}
              />
            </div>

            {/* Included Looping Motion Videos */}
            {(visualFilter === 'all' || visualFilter === 'video') && filteredVideos.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    {t.includedVideos}
                  </h3>
                  <span className="text-[10px] font-mono-tabular text-slate-500 dark:text-zinc-400">
                    {filteredVideos.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {filteredVideos.map((vid) => {
                    const selected =
                      project.background.kind === 'video' &&
                      project.background.videoId === vid.id;
                    const shouldPlayThumb = hoveredVideoId === vid.id;
                    const isThumbLoading = shouldPlayThumb && Boolean(loadingThumbVideos[vid.id]);
                    return (
                      <button
                        key={vid.id}
                        type="button"
                        onMouseEnter={() => {
                          warmVideoPosterAndClip(vid.poster, vid.src);
                          setHoveredVideoId(vid.id);
                        }}
                        onMouseLeave={() => setHoveredVideoId((prev) => (prev === vid.id ? null : prev))}
                        onFocus={() => {
                          warmVideoPosterAndClip(vid.poster, vid.src);
                          setHoveredVideoId(vid.id);
                        }}
                        onBlur={() => setHoveredVideoId((prev) => (prev === vid.id ? null : prev))}
                        onClick={() => {
                          warmVideoAsset(vid.src, true);
                          onUpdateBackground({ kind: 'video', videoId: vid.id, motion: 'static' });
                        }}
                        className={`group relative rounded-lg overflow-hidden border text-start transition-all ${
                          selected
                            ? 'border-[#B8862D] dark:border-[#D4A853] ring-1 ring-[#B8862D] dark:ring-[#D4A853]'
                            : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/30'
                        }`}
                      >
                        <div className="relative h-20 w-full bg-slate-200 dark:bg-[#161922] overflow-hidden">
                          {vid.poster && (
                            <LoadedImage
                              src={vid.poster}
                              alt={vid.name}
                              loading="lazy"
                              spinnerSize="xs"
                              wrapperClassName="relative w-full h-full bg-slate-200 dark:bg-[#161922] overflow-hidden"
                              className="w-full h-full object-cover"
                            />
                          )}
                          {shouldPlayThumb && (
                            <video
                              src={vid.src}
                              poster={vid.poster}
                              autoPlay
                              loop
                              muted
                              playsInline
                              preload="metadata"
                              onLoadStart={() =>
                                setLoadingThumbVideos((prev) => (prev[vid.id] ? prev : { ...prev, [vid.id]: true }))
                              }
                              onWaiting={() =>
                                setLoadingThumbVideos((prev) => (prev[vid.id] ? prev : { ...prev, [vid.id]: true }))
                              }
                              onLoadedData={() =>
                                setLoadingThumbVideos((prev) => (prev[vid.id] ? { ...prev, [vid.id]: false } : prev))
                              }
                              onCanPlay={() =>
                                setLoadingThumbVideos((prev) => (prev[vid.id] ? { ...prev, [vid.id]: false } : prev))
                              }
                              onError={() =>
                                setLoadingThumbVideos((prev) => (prev[vid.id] ? { ...prev, [vid.id]: false } : prev))
                              }
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                          )}
                          <LoadingMediaOverlay
                            visible={isThumbLoading}
                            tone="backdrop"
                            spinnerSize="xs"
                          />
                        </div>
                        <div className="p-2 bg-slate-50 dark:bg-[#161922]">
                          <div className="text-[11px] font-medium text-slate-900 dark:text-white truncate">
                            {vid.name}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                            {vid.mood}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Included Curated Photography */}
            {(visualFilter === 'all' || visualFilter === 'photo') && filteredPhotos.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    {t.includedPhotos}
                  </h3>
                  <span className="text-[10px] font-mono-tabular text-slate-500 dark:text-zinc-400">
                    {filteredPhotos.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {filteredPhotos.map((photo) => {
                    const selected =
                      project.background.kind === 'photo' &&
                      project.background.photoId === photo.id;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onMouseEnter={() => preloadImageAsset(photo.src)}
                        onFocus={() => preloadImageAsset(photo.src)}
                        onClick={() =>
                          onUpdateBackground({ kind: 'photo', photoId: photo.id })
                        }
                        className={`group relative rounded-lg overflow-hidden border text-start transition-all ${
                          selected
                            ? 'border-[#B8862D] dark:border-[#D4A853] ring-1 ring-[#B8862D] dark:ring-[#D4A853]'
                            : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/30'
                        }`}
                      >
                        <LoadedImage
                          src={photo.src}
                          alt={photo.name}
                          loading="lazy"
                          spinnerSize="xs"
                          wrapperClassName="relative h-20 w-full bg-slate-200 dark:bg-[#191D28] overflow-hidden"
                          className="w-full h-full object-cover"
                        />
                        <div className="p-2 bg-slate-50 dark:bg-[#161922]">
                          <div className="text-[11px] font-medium text-slate-900 dark:text-white truncate">
                            {photo.name}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                            {photo.mood}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Procedural Motion Designs */}
            {(visualFilter === 'all' || visualFilter === 'design') && filteredDesigns.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    {t.includedDesigns}
                  </h3>
                  <span className="text-[10px] font-mono-tabular text-slate-500 dark:text-zinc-400">
                    {filteredDesigns.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {filteredDesigns.map((design, idx) => {
                    const selected =
                      project.background.kind === 'design' &&
                      project.background.designId === design.id;
                    return (
                      <button
                        key={design.id}
                        type="button"
                        onClick={() => {
                          if (designAnimTimerRef.current) {
                            window.clearTimeout(designAnimTimerRef.current);
                          }
                          setActivatingDesignId(null);
                          onUpdateBackground({
                            kind: 'design',
                            designId: design.id,
                            scrimOpacity: design.isLightSurface ? 0 : 0.2,
                          });
                          onUpdateTypography({
                            textColor: design.defaultTextColor,
                            accentColor: design.defaultAccentColor,
                          });
                        }}
                        className={`w-full p-2.5 rounded-lg border text-start flex items-center gap-3 transition-colors ${
                          selected
                            ? 'bg-[#C9963B]/10 dark:bg-[#1B202C] border-[#B8862D] dark:border-[#D4A853]'
                            : 'bg-slate-50 dark:bg-[#161922] border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25'
                        }`}
                      >
                        <DesignSwatchPreview
                          designId={design.id}
                          previewBg={design.previewBg}
                          staggerIndex={idx}
                          isSelected={selected}
                          isActivating={activatingDesignId === design.id}
                          className="w-12 h-12 rounded-lg shrink-0 border border-black/15 dark:border-white/20 shadow-sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {design.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                            {design.description}
                          </div>
                        </div>
                        {selected && (
                          <Check className="w-4 h-4 text-[#B8862D] dark:text-[#D4A853] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Background Adjustments */}
            <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-3.5">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                {t.atmosphereMotion}
              </h3>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                  <span>{t.contrastScrim}</span>
                  <span className="font-mono-tabular text-slate-800 dark:text-zinc-200">
                    {Math.round(project.background.scrimOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.85}
                  step={0.05}
                  value={project.background.scrimOpacity}
                  onChange={(e) =>
                    onUpdateBackground({ scrimOpacity: parseFloat(e.target.value) })
                  }
                  className="w-full"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                  <span>{t.backdropBlur}</span>
                  <span className="font-mono-tabular text-slate-800 dark:text-zinc-200">
                    {project.background.blurPx}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={1}
                  value={project.background.blurPx}
                  onChange={(e) =>
                    onUpdateBackground({ blurPx: parseInt(e.target.value, 10) })
                  }
                  className="w-full"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                  <span>{t.vignette}</span>
                  <span className="font-mono-tabular text-slate-800 dark:text-zinc-200">
                    {Math.round(project.background.vignette * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={project.background.vignette}
                  onChange={(e) =>
                    onUpdateBackground({ vignette: parseFloat(e.target.value) })
                  }
                  className="w-full"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {t.cameraMotion}
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {MOTION_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onUpdateBackground({ motion: m.id })}
                      className={`py-1.5 px-2 rounded text-[11px] font-medium border transition-colors ${
                        project.background.motion === m.id
                          ? 'bg-[#C9963B]/15 border-[#B8862D] dark:border-[#D4A853] text-[#B8862D] dark:text-[#D4A853]'
                          : 'bg-slate-50 dark:bg-[#161922] border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'quran' && (
          <div key="tab-quran" className={`space-y-4 ${isRapidTabSwitch ? '' : 'bayan-mode-enter'}`}>
            {/* Sub-mode Toggle: From Website vs Custom */}
            <SlidingSegmentedControl
              value={quranSubMode}
              onChange={setQuranSubMode}
              className="grid p-1 rounded-lg bg-slate-100 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/10"
              buttonClassName="py-1.5 px-2 text-xs font-medium rounded-md"
              indicatorClassName="bg-white dark:bg-[#1B202C] shadow-sm rounded-md"
              options={[
                { id: 'website', label: t.fromWebsite },
                { id: 'custom', label: t.customText },
              ]}
            />

            {quranSubMode === 'website' ? (
              <div className="space-y-4">
                <div className={`${cardBase} space-y-2.5`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {t.loadSurahAyahs}
                    </span>
                    <button
                      type="button"
                      onClick={onOpenFullQuranBrowser}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B8862D] dark:text-[#D4A853] hover:underline"
                    >
                      <Search className="w-3 h-3" aria-hidden="true" />
                      <span>{t.browseAll114}</span>
                    </button>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {t.surahLabel}
                    </span>
                    <ScrollFadeSelect
                      value={String(selectedSurah)}
                      options={surahOptions}
                      onChange={(val) => {
                        const num = Number(val);
                        const meta = SURAH_INDEX.find((s) => s.number === num);
                        setSelectedSurah(num);
                        setFromAyah(1);
                        setToAyah(Math.min(5, meta?.numberOfAyahs || 5));
                        setHasUnloadedSelection(true);
                        setLoadStatus(null);
                      }}
                      ariaLabel={t.surahLabel}
                      searchPlaceholder={t.searchSurahPlaceholder}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <AyahStepper
                        label={t.fromAyah}
                        value={fromAyah}
                        min={1}
                        max={currentSurahMeta.numberOfAyahs}
                        onChange={(nextFrom) => {
                          setFromAyah(nextFrom);
                          if (toAyah < nextFrom) {
                            setToAyah(nextFrom);
                          }
                          setHasUnloadedSelection(true);
                          setLoadStatus(null);
                        }}
                        decreaseLabel={t.decreaseLabel}
                        increaseLabel={t.increaseLabel}
                        compact
                      />
                      <AyahStepper
                        label={t.toAyah}
                        value={toAyah}
                        min={1}
                        max={currentSurahMeta.numberOfAyahs}
                        onChange={(nextTo) => {
                          setToAyah(nextTo);
                          if (fromAyah > nextTo) {
                            setFromAyah(nextTo);
                          }
                          setHasUnloadedSelection(true);
                          setLoadStatus(null);
                        }}
                        decreaseLabel={t.decreaseLabel}
                        increaseLabel={t.increaseLabel}
                        compact
                      />
                    </div>
                    <div className="flex items-center justify-between px-0.5 text-[11px] font-mono-tabular text-slate-500 dark:text-zinc-400">
                      <span>{currentSurahMeta.englishName}</span>
                      <span className="text-[#8C6114] dark:text-[#D4A853] font-medium">
                        {Math.max(1, toAyah - fromAyah + 1)}{' '}
                        {Math.max(1, toAyah - fromAyah + 1) === 1
                          ? t.ayahSelectedLabel
                          : t.ayahsSelectedLabel}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {t.translationLabel}
                    </span>
                    <ScrollFadeSelect
                      value={translationEd}
                      options={translationOptions}
                      onChange={(val) => {
                        manualTranslationRef.current = true;
                        setTranslationEd(val);
                        setHasUnloadedSelection(true);
                        setLoadStatus(null);
                      }}
                      ariaLabel={t.translationLabel}
                      searchPlaceholder={t.translationLabel}
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {t.chooseReciter}
                    </span>
                    <ScrollFadeSelect
                      value={project.audio.reciterId}
                      options={reciterOptions}
                      onChange={onChangeReciter}
                      ariaLabel={t.chooseReciter}
                      searchPlaceholder={t.chooseReciter}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleLoadFromWebsite}
                    disabled={isLoadingVerses}
                    className="bayan-cta-anticipation w-full py-2.5 px-3 rounded-lg bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] disabled:opacity-60 text-xs font-semibold flex items-center justify-center gap-2"
                  >
                    {isLoadingVerses && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <span>
                      {isLoadingVerses ? t.fetchingVerses : t.loadVersesBtn}
                    </span>
                  </button>

                  {loadStatus && (
                    <p className="text-[11px] text-slate-700 dark:text-zinc-300">
                      {loadStatus}
                    </p>
                  )}
                </div>

                {/* Built-in Quick Passages */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    {t.quickBuiltIn}
                  </h3>
                  <div className="space-y-1.5">
                    {BUILTIN_COLLECTION.map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        disabled={isLoadingVerses}
                        onClick={() => handleQuickCollection(col.id)}
                        className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-[#161922] border border-slate-200 dark:border-white/10 hover:border-[#B8862D] dark:hover:border-[#D4A853]/60 disabled:opacity-60 text-start flex items-center justify-between gap-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-slate-900 dark:text-white truncate">
                            {col.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                            {col.surahLabel} · {col.verses.length} {unloadCopy.slidesLabel}
                          </div>
                        </div>
                        <span className="text-[11px] font-medium text-[#B8862D] dark:text-[#D4A853] shrink-0">
                          {t.loadInStudio.split(' ')[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* Custom Slide Text Editor */
              activeSlide && (
                <div className={`${cardBase} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {t.editingSlide} {activeSlideIndex + 1} {t.ofWord}{' '}
                      {project.slides.length}
                    </span>
                  </div>

                  <label className="block">
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {t.arabicTextLabel}
                    </span>
                    <textarea
                      dir="rtl"
                      rows={3}
                      value={activeSlide.arabicText}
                      onChange={(e) =>
                        onUpdateSlide(activeSlideIndex, { arabicText: e.target.value })
                      }
                      placeholder="اكتب الآية أو الدعاء هنا..."
                      style={{
                        fontFamily: `"${project.typography.arabicFont || 'KFGQPC Uthmanic Script HAFS'}", "KFGQPC Uthmanic Script HAFS", "Amiri Quran", serif`,
                      }}
                      className="mt-1 w-full rounded-md bg-white dark:bg-[#0D0F14] border border-slate-200 dark:border-white/15 px-3 py-2 text-base font-arabic-uthmanic text-slate-900 dark:text-white leading-relaxed"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {t.translationSubLabel}
                    </span>
                    <textarea
                      rows={3}
                      value={activeSlide.translationText}
                      onChange={(e) =>
                        onUpdateSlide(activeSlideIndex, {
                          translationText: e.target.value,
                        })
                      }
                      placeholder="Enter translation or reflection..."
                      className="mt-1 w-full rounded-md bg-white dark:bg-[#0D0F14] border border-slate-200 dark:border-white/15 px-3 py-2 text-xs text-slate-900 dark:text-white leading-relaxed"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {t.citationLabel}
                    </span>
                    <input
                      type="text"
                      value={activeSlide.referenceLabel}
                      onChange={(e) =>
                        onUpdateSlide(activeSlideIndex, {
                          referenceLabel: e.target.value,
                        })
                      }
                      placeholder="e.g. Surah Ash-Sharh · 94:5"
                      className={`mt-1 ${inputBase}`}
                    />
                  </label>
                </div>
              )
            )}

            {/* Active Ayah Timing (Start / Duration / End) */}
            {activeSlide && (() => {
              let startSec = 0;
              for (let i = 0; i < activeSlideIndex && i < project.slides.length; i++) {
                startSec += Math.max(0.5, project.slides[i].durationSec || 5);
              }
              const durSec = Math.max(0.5, activeSlide.durationSec || 5);
              const endSec = Math.round((startSec + durSec) * 10) / 10;

              return (
                <div className={`${cardBase} space-y-2.5`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {t.ayahTimingTitle} ({activeSlideIndex + 1})
                      </span>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-zinc-400 truncate max-w-[140px]">
                      {activeSlide.referenceLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2" dir="ltr">
                    <div>
                      <span className="text-[10px] text-slate-500 dark:text-zinc-400">
                        {t.startSec}
                      </span>
                      <div className="mt-1 rounded-md bg-slate-100 dark:bg-[#0D0F14]/70 border border-slate-200 dark:border-white/10 px-2 py-1.5 text-xs font-mono-tabular text-slate-500 dark:text-zinc-400 text-center">
                        {startSec.toFixed(1)}
                      </div>
                    </div>

                    <label className="block">
                      <span className="text-[10px] text-slate-500 dark:text-zinc-400">
                        {t.durationSec}
                      </span>
                      <BufferedNumberInput
                        min={0.5}
                        max={120}
                        step={0.1}
                        decimals={1}
                        value={durSec}
                        ariaLabel={t.durationSec}
                        onCommit={(nextDur) =>
                          onUpdateSlide(activeSlideIndex, { durationSec: nextDur })
                        }
                        className={`mt-1 font-mono-tabular text-center ${inputBase}`}
                      />
                    </label>

                    <label className="block">
                      <span className="text-[10px] text-slate-500 dark:text-zinc-400">
                        {t.endSec}
                      </span>
                      <BufferedNumberInput
                        min={Math.round((startSec + 0.5) * 10) / 10}
                        max={Math.max(600, Math.round((startSec + 120) * 10) / 10)}
                        step={0.1}
                        decimals={1}
                        value={endSec}
                        ariaLabel={t.endSec}
                        onCommit={(targetEnd) => {
                          const nextDur = Math.max(
                            0.5,
                            Math.min(120, Math.round((targetEnd - startSec) * 10) / 10)
                          );
                          onUpdateSlide(activeSlideIndex, { durationSec: nextDur });
                        }}
                        className={`mt-1 font-mono-tabular text-center ${inputBase}`}
                      />
                    </label>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                    {project.audio.mode === 'custom'
                      ? t.timingHintCustom
                      : t.timingHintReciter}
                  </p>
                </div>
              );
            })()}

            {/* Audio & Recitation Track Section */}
            <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-3">
              <div className="flex items-center gap-2">
                <Music className="w-3.5 h-3.5 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                  {t.recitationAudioTrack}
                </h3>
              </div>

              <SlidingSegmentedControl
                value={project.audio.mode}
                onChange={(mode) => onUpdateAudio({ mode })}
                ariaLabel={t.recitationAudioTrack}
                className="grid p-1 rounded-lg bg-slate-100 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/10"
                buttonClassName="py-1.5 px-1.5 text-[11px] font-medium rounded-md"
                indicatorClassName="bg-white dark:bg-[#1B202C] shadow-sm rounded-md"
                options={[
                  { id: 'reciter', label: t.modeReciter },
                  { id: 'custom', label: t.modeCustomMp3 },
                  { id: 'none', label: t.modeSilent },
                ]}
              />

              {project.audio.mode === 'reciter' && (
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {t.quranReciterLabel}
                    </span>
                    <ScrollFadeSelect
                      value={project.audio.reciterId}
                      options={reciterOptions}
                      onChange={onChangeReciter}
                      ariaLabel={t.quranReciterLabel}
                      searchPlaceholder={t.chooseReciter}
                    />
                  </div>

                  {recitationCoverage.isReciterMode && recitationCoverage.missingSlides.length > 0 && (
                    <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="space-y-0.5">
                        <div className="font-semibold">
                          Partial Recording · {recitationCoverage.missingSlides.length} Not Recorded
                        </div>
                        <p className="text-[10px] leading-relaxed opacity-90">
                          {recitationCoverage.missingSurahs.length > 0
                            ? `Surah not recorded: ${recitationCoverage.missingSurahs.map((s) => `${s.nameEnglish} (${s.surahNumber})`).join(', ')}. `
                            : ''}
                          {recitationCoverage.missingVerses.length > 0
                            ? `Verses not available: ${recitationCoverage.missingVerses.map((v) => v.referenceLabel).slice(0, 4).join(', ')}${recitationCoverage.missingVerses.length > 4 ? '...' : ''}. `
                            : ''}
                          Missing audio slides play silently.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 text-xs text-slate-700 dark:text-zinc-300">
                    <label htmlFor="inspector-autofit-toggle" className="cursor-pointer flex-1 py-0.5">
                      {t.autoFitTiming}
                    </label>
                    <SmoothToggle
                      id="inspector-autofit-toggle"
                      checked={project.audio.autoFitDuration}
                      onChange={(checked) => onUpdateAudio({ autoFitDuration: checked })}
                      ariaLabel={t.autoFitTiming}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={onSyncReciterDurations}
                    disabled={isSyncingAudio}
                    className="bayan-squash-press w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#161922] hover:border-[#B8862D] dark:hover:border-[#D4A853] text-xs font-medium text-slate-700 dark:text-zinc-200 hover:text-[#B8862D] dark:hover:text-[#D4A853] disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    {isSyncingAudio ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Wand2 className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isSyncingAudio ? t.measuringQari : t.syncAllAyahsBtn}
                    </span>
                  </button>
                </div>
              )}

              {project.audio.mode === 'custom' && (
                <div className="space-y-2">
                  <input
                    ref={audioInputRef}
                    type="file"
                    accept="audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/x-m4a,audio/ogg,audio/webm,audio/aac"
                    onChange={handleAudioUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    className="w-full py-2 px-3 rounded-lg border border-dashed border-slate-300 dark:border-white/20 hover:border-[#B8862D] dark:hover:border-[#D4A853] bg-slate-50 dark:bg-[#161922] text-xs text-slate-700 dark:text-zinc-200 flex items-center justify-center gap-2"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#B8862D] dark:text-[#D4A853]" />
                    <span className="truncate">
                      {project.audio.customAudioName || t.uploadAudioBtn}
                    </span>
                  </button>
                  {audioUploadError && (
                    <p className="text-[11px] text-red-600 dark:text-red-400">
                      {audioUploadError}
                    </p>
                  )}
                </div>
              )}

              {project.audio.mode !== 'none' && (
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                    <span>{t.audioVolume}</span>
                    <span className="font-mono-tabular text-slate-800 dark:text-zinc-200">
                      {Math.round(project.audio.volume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={project.audio.volume}
                    onChange={(e) =>
                      onUpdateAudio({ volume: parseFloat(e.target.value) })
                    }
                    className="w-full"
                  />
                </label>
              )}
            </div>
          </div>
        )}

        {activeTab === 'style' && (
          <div key="tab-style" className={`space-y-5 ${isRapidTabSwitch ? '' : 'bayan-mode-enter'}`}>
            {/* Layout Presets — Visual composition previews */}
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.compositionLayout}
              </h2>
              <div className="grid grid-cols-2 gap-1.5">
                {LAYOUT_OPTIONS.map((opt) => {
                  const isActive = project.ornaments.layout === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateOrnaments({ layout: opt.id })}
                      className={`group flex flex-col overflow-hidden rounded-lg border text-start transition-colors ${
                        isActive
                          ? 'bg-[#C9963B]/10 border-[#B8862D] dark:border-[#D4A853]'
                          : 'bg-slate-50 dark:bg-[#161922] border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25'
                      }`}
                    >
                      <div className="relative w-full h-11 bg-[#0E1117] overflow-hidden border-b border-black/20 dark:border-white/5">
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 pointer-events-none opacity-40"
                          style={{
                            background: `radial-gradient(circle at 50% 55%, ${project.typography.accentColor}26 0%, transparent 74%)`,
                          }}
                        />
                        <LayoutMiniatureThumb
                          id={opt.id}
                          accentColor={project.typography.accentColor}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                        <span
                          className={`text-[10.5px] font-medium truncate ${
                            isActive
                              ? 'text-[#B8862D] dark:text-[#D4A853]'
                              : 'text-slate-600 dark:text-zinc-400 group-hover:text-slate-900 dark:group-hover:text-zinc-200'
                          }`}
                        >
                          {opt.label}
                        </span>
                        {isActive && (
                          <Check className="w-3 h-3 shrink-0 text-[#B8862D] dark:text-[#D4A853]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Fonts */}
            <div className="space-y-3">
              <div className="space-y-1">
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {t.arabicFontLabel}
                </span>
                <ScrollFadeSelect
                  value={project.typography.arabicFont}
                  options={arabicFontOptions}
                  onChange={(val) =>
                    onUpdateTypography({ arabicFont: val as ArabicFontId })
                  }
                  ariaLabel={t.arabicFontLabel}
                  searchPlaceholder="Search 28 Quranic & Arabic fonts..."
                />
              </div>

              <div className="space-y-1">
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {t.translationFontLabel}
                </span>
                <ScrollFadeSelect
                  value={project.typography.translationFont}
                  options={translationFontOptions}
                  onChange={(val) =>
                    onUpdateTypography({
                      translationFont: val as TranslationFontId,
                    })
                  }
                  ariaLabel={t.translationFontLabel}
                  searchPlaceholder="Search translation fonts..."
                />
              </div>
            </div>

            {/* Type Scale Sliders */}
            <div className="space-y-3">
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                  <span>{t.arabicSize}</span>
                  <span className="font-mono-tabular text-slate-800 dark:text-zinc-200">
                    {Math.round(project.typography.arabicScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.65}
                  max={1.45}
                  step={0.05}
                  value={project.typography.arabicScale}
                  onChange={(e) =>
                    onUpdateTypography({ arabicScale: parseFloat(e.target.value) })
                  }
                  className="w-full"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                  <span>{t.translationSize}</span>
                  <span className="font-mono-tabular text-slate-800 dark:text-zinc-200">
                    {Math.round(project.typography.translationScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.65}
                  max={1.45}
                  step={0.05}
                  value={project.typography.translationScale}
                  onChange={(e) =>
                    onUpdateTypography({
                      translationScale: parseFloat(e.target.value),
                    })
                  }
                  className="w-full"
                />
              </label>
            </div>

            {/* Colors */}
            <div className="space-y-3.5">
              <ColorPickerField
                label={t.textColor}
                value={project.typography.textColor}
                quickSwatches={TEXT_SWATCHES}
                modalSwatches={TEXT_MODAL_SWATCHES}
                onChange={(hex) => onUpdateTypography({ textColor: hex })}
                t={t}
              />

              <ColorPickerField
                label={t.accentColor}
                value={project.typography.accentColor}
                quickSwatches={ACCENT_SWATCHES}
                modalSwatches={ACCENT_MODAL_SWATCHES}
                onChange={(hex) => onUpdateTypography({ accentColor: hex })}
                t={t}
              />
            </div>

            {/* Text Animation — Pre-loaded live preview tiles */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {t.verseTransition}
                </span>
                {onPreviewAnimation && (
                  <button
                    type="button"
                    onClick={onPreviewAnimation}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium text-[#B8862D] dark:text-[#D4A853] bg-[#C9963B]/10 hover:bg-[#C9963B]/20 border border-[#B8862D]/25 dark:border-[#D4A853]/30 transition-colors"
                    aria-label="Replay text animation preview"
                  >
                    <Play className="w-2.5 h-2.5 fill-current" />
                    <span>Preview</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {ANIMATION_OPTIONS.map((anim) => {
                  const isActive = project.ornaments.animation === anim.id;
                  return (
                    <button
                      key={anim.id}
                      type="button"
                      onClick={() => {
                        onUpdateOrnaments({ animation: anim.id });
                        onPreviewAnimation?.();
                      }}
                      className={`bayan-anim-card ${isActive ? 'is-active' : ''} group flex flex-col overflow-hidden rounded-lg border text-start transition-colors ${
                        isActive
                          ? 'bg-[#C9963B]/10 border-[#B8862D] dark:border-[#D4A853]'
                          : 'bg-slate-50 dark:bg-[#161922] border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25'
                      }`}
                    >
                      <div
                        className="relative w-full h-11 bg-[#0E1117] flex items-center justify-center overflow-hidden border-b border-black/20 dark:border-white/5"
                        style={
                          {
                            '--bayan-preview-glow': project.typography.accentColor,
                          } as React.CSSProperties
                        }
                      >
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 pointer-events-none opacity-40"
                          style={{
                            background: `radial-gradient(circle at 50% 60%, ${project.typography.accentColor}26 0%, transparent 72%)`,
                          }}
                        />
                        <span
                          dir="rtl"
                          className={`bayan-anim-preview bayan-anim-preview-${anim.id} relative z-10 text-[13px] select-none pointer-events-none ${
                            isActive ? 'text-[#F8F5EE]' : 'text-zinc-200/90'
                          }`}
                          style={{
                            fontFamily: `"${project.typography.arabicFont}", "Kufam", "Amiri Quran", serif`,
                          }}
                        >
                          بِسْمِ ٱللَّهِ
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                        <span
                          className={`text-[10.5px] font-medium truncate ${
                            isActive
                              ? 'text-[#B8862D] dark:text-[#D4A853]'
                              : 'text-slate-600 dark:text-zinc-400 group-hover:text-slate-900 dark:group-hover:text-zinc-200'
                          }`}
                        >
                          {anim.label}
                        </span>
                        {isActive && (
                          <Check className="w-3 h-3 shrink-0 text-[#B8862D] dark:text-[#D4A853]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Element Toggles */}
            <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2.5">
              <div className="flex items-center justify-between gap-3 text-xs text-slate-700 dark:text-zinc-300">
                <label htmlFor="toggle-translation" className="cursor-pointer flex-1 py-0.5">
                  {t.showTranslation}
                </label>
                <SmoothToggle
                  id="toggle-translation"
                  checked={project.typography.showTranslation}
                  onChange={(v) => onUpdateTypography({ showTranslation: v })}
                  ariaLabel={t.showTranslation}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3 text-xs text-slate-700 dark:text-zinc-300">
                  <label htmlFor="toggle-citation" className="cursor-pointer flex-1 py-0.5">
                    {t.showCitation}
                  </label>
                  <SmoothToggle
                    id="toggle-citation"
                    checked={project.typography.showReference}
                    onChange={(v) =>
                      onUpdateTypography({
                        showReference: v,
                        referenceFormat: project.typography.referenceFormat || 'english',
                        referenceStyle: project.typography.referenceStyle || 'minimal',
                        referencePosition: project.typography.referencePosition || 'below-verse',
                        referenceScale: project.typography.referenceScale ?? 1,
                      })
                    }
                    ariaLabel={t.showCitation}
                  />
                </div>

                {project.typography.showReference && (
                  <div className="space-y-3 p-2.5 rounded-lg bg-slate-50 dark:bg-[#161922] border border-slate-200 dark:border-white/10">
                    {/* Live Citation Preview */}
                    {(() => {
                      const activeFmt = project.typography.referenceFormat || 'english';
                      const activeStyle = project.typography.referenceStyle || 'minimal';
                      const previewSample = formatCitationLabel(
                        activeSlide || {
                          surahNumber: 2,
                          surahNameArabic: 'سُورَةُ البَقَرَةِ',
                          surahNameEnglish: 'Al-Baqarah',
                          ayahNumber: 255,
                          arabicText: '',
                          referenceLabel: 'Surah Al-Baqarah · 2:255',
                        },
                        activeFmt
                      );
                      const hasRtlPreview =
                        /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u0780-\u07BF\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(
                          previewSample
                        );
                      const previewFont = resolveCitationFontSpec(
                        project.typography,
                        activeFmt,
                        hasRtlPreview
                      );
                      return (
                        <div className="rounded-lg bg-gradient-to-br from-[#0F131C] to-[#171D2B] border border-white/10 px-3 py-2.5 flex flex-col items-center justify-center gap-1">
                          <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-400 self-start">
                            Citation Preview
                          </span>
                          <div className="w-full flex items-center justify-center py-0.5">
                            {activeStyle === 'pill' ? (
                              <span
                                dir={activeFmt === 'arabic' ? 'rtl' : 'ltr'}
                                style={{
                                  color: project.typography.accentColor,
                                  borderColor: project.typography.accentColor,
                                  fontFamily: previewFont.fontFamily,
                                  fontWeight: previewFont.fontWeight,
                                }}
                                className="inline-flex items-center px-3 py-1 rounded-full text-[11px] bg-[#0A0E16]/75 border border-current/40 max-w-full truncate"
                              >
                                {previewSample}
                              </span>
                            ) : activeStyle === 'ornamented' ? (
                              <span className="inline-flex items-center gap-2 max-w-full">
                                <span
                                  style={{ backgroundColor: project.typography.accentColor }}
                                  className="w-5 h-px opacity-55 shrink-0"
                                  aria-hidden="true"
                                />
                                <span
                                  dir={activeFmt === 'arabic' ? 'rtl' : 'ltr'}
                                  style={{
                                    color: project.typography.accentColor,
                                    fontFamily: previewFont.fontFamily,
                                    fontWeight: previewFont.fontWeight,
                                  }}
                                  className="text-[11px] truncate"
                                >
                                  {previewSample}
                                </span>
                                <span
                                  style={{ backgroundColor: project.typography.accentColor }}
                                  className="w-5 h-px opacity-55 shrink-0"
                                  aria-hidden="true"
                                />
                              </span>
                            ) : (
                              <span
                                dir={activeFmt === 'arabic' ? 'rtl' : 'ltr'}
                                style={{
                                  color: project.typography.accentColor,
                                  fontFamily: previewFont.fontFamily,
                                  fontWeight: previewFont.fontWeight,
                                }}
                                className="text-[11px] truncate max-w-full"
                              >
                                {previewSample}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Citation Format */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                        Citation Format
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { id: 'english', label: 'English' },
                            { id: 'arabic', label: 'Arabic (عربي)' },
                            { id: 'short', label: 'Compact' },
                            { id: 'surah-only', label: 'Surah Name Only' },
                            { id: 'bilingual', label: 'Bilingual (EN + AR)', spanTwo: true },
                          ] as { id: CitationFormat; label: string; spanTwo?: boolean }[]
                        ).map((opt) => {
                          const selected =
                            (project.typography.referenceFormat || 'english') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onUpdateTypography({ referenceFormat: opt.id })}
                              className={`py-1.5 px-2 rounded-md border text-[11px] font-medium transition-colors ${
                                opt.spanTwo ? 'col-span-2' : ''
                              } ${
                                selected
                                  ? 'bg-[#C9963B]/15 border-[#B8862D] dark:border-[#D4A853] text-[#B8862D] dark:text-[#D4A853]'
                                  : 'bg-white dark:bg-[#0D0F14] border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-white/25'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Citation Style */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                        Citation Style
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'minimal', label: 'Minimal' },
                            { id: 'pill', label: 'Badge' },
                            { id: 'ornamented', label: 'Lined' },
                          ] as { id: CitationStyle; label: string }[]
                        ).map((opt) => {
                          const selected =
                            (project.typography.referenceStyle || 'minimal') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onUpdateTypography({ referenceStyle: opt.id })}
                              className={`py-1.5 px-2 rounded-md border text-[11px] font-medium transition-colors ${
                                selected
                                  ? 'bg-[#C9963B]/15 border-[#B8862D] dark:border-[#D4A853] text-[#B8862D] dark:text-[#D4A853]'
                                  : 'bg-white dark:bg-[#0D0F14] border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-white/25'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Citation Placement */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                        Placement
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'above-verse', label: 'Above Verse' },
                            { id: 'below-verse', label: 'Below Verse' },
                            { id: 'bottom-footer', label: 'Footer' },
                          ] as { id: CitationPosition; label: string }[]
                        ).map((opt) => {
                          const selected =
                            (project.typography.referencePosition || 'below-verse') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onUpdateTypography({ referencePosition: opt.id })}
                              className={`py-1.5 px-1.5 rounded-md border text-[11px] font-medium transition-colors ${
                                selected
                                  ? 'bg-[#C9963B]/15 border-[#B8862D] dark:border-[#D4A853] text-[#B8862D] dark:text-[#D4A853]'
                                  : 'bg-white dark:bg-[#0D0F14] border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-white/25'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Citation Size Slider */}
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                        <span>Citation Size</span>
                        <span className="font-mono-tabular text-slate-800 dark:text-zinc-200">
                          {Math.round((project.typography.referenceScale ?? 1) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.75}
                        max={1.4}
                        step={0.05}
                        value={project.typography.referenceScale ?? 1}
                        onChange={(e) =>
                          onUpdateTypography({
                            referenceScale: parseFloat(e.target.value),
                          })
                        }
                        className="w-full"
                      />
                    </label>
                  </div>
                )}
              </div>

              {(
                [
                  {
                    id: 'toggle-bismillah',
                    label: t.showBismillah,
                    checked: project.typography.showBismillah,
                    onChange: (v: boolean) =>
                      onUpdateTypography({ showBismillah: v }),
                  },
                  {
                    id: 'toggle-ayah-marker',
                    label: t.showAyahMarker,
                    checked: project.typography.showAyahNumber !== false,
                    onChange: (v: boolean) =>
                      onUpdateTypography({ showAyahNumber: v }),
                  },
                  {
                    id: 'toggle-frame',
                    label: t.cornerBrackets,
                    checked: project.ornaments.showFrame,
                    onChange: (v: boolean) =>
                      onUpdateOrnaments({ showFrame: v }),
                  },
                  {
                    id: 'toggle-progress',
                    label: t.bottomProgressBar,
                    checked: project.ornaments.showProgressBar,
                    onChange: (v: boolean) =>
                      onUpdateOrnaments({ showProgressBar: v }),
                  },
                ] as const
              ).map((toggle) => (
                <div
                  key={toggle.id}
                  className="flex items-center justify-between gap-3 text-xs text-slate-700 dark:text-zinc-300"
                >
                  <label htmlFor={toggle.id} className="cursor-pointer flex-1 py-0.5">
                    {toggle.label}
                  </label>
                  <SmoothToggle
                    id={toggle.id}
                    checked={toggle.checked}
                    onChange={toggle.onChange}
                    ariaLabel={toggle.label}
                  />
                </div>
              ))}

              <label className="block pt-1">
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {t.watermarkLabel}
                </span>
                <input
                  type="text"
                  value={project.ornaments.watermark}
                  onChange={(e) =>
                    onUpdateOrnaments({ watermark: e.target.value })
                  }
                  placeholder="@yourchannel"
                  className={`mt-1 ${inputBase}`}
                />
              </label>

              {/* Custom Creator Watermark Logo */}
              <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    Creator Watermark Logo
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-zinc-400">
                    PNG / WebP / SVG
                  </span>
                </div>

                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                  onChange={handleWatermarkLogoUpload}
                  className="hidden"
                />

                {!project.ornaments.watermarkLogoUrl ? (
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="w-full py-2.5 px-3 rounded-lg border border-dashed border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-[#161922] hover:border-[#B8862D] dark:hover:border-[#D4A853] text-xs font-medium text-slate-700 dark:text-zinc-200 flex items-center justify-center gap-2 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />
                    <span>Upload Translucent Logo</span>
                  </button>
                ) : (
                  <div className="space-y-3 p-2.5 rounded-lg bg-slate-50 dark:bg-[#161922] border border-slate-200 dark:border-white/10">
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 rounded-md bg-slate-200/70 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/10 flex items-center justify-center p-1.5 shrink-0 overflow-hidden">
                        <img
                          src={project.ornaments.watermarkLogoUrl}
                          alt={project.ornaments.watermarkLogoName || 'Creator watermark logo'}
                          style={{
                            opacity: Math.max(
                              0.1,
                              Math.min(1, project.ornaments.watermarkLogoOpacity ?? 0.45)
                            ),
                          }}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-slate-900 dark:text-white truncate">
                          {project.ornaments.watermarkLogoName || 'Creator logo'}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => logoInputRef.current?.click()}
                            className="text-[11px] font-medium text-[#B8862D] dark:text-[#D4A853] hover:underline"
                          >
                            Replace
                          </button>
                          <span className="text-slate-300 dark:text-zinc-600">·</span>
                          <button
                            type="button"
                            onClick={() => {
                              setLogoUploadError(null);
                              onUpdateOrnaments({
                                watermarkLogoUrl: null,
                                watermarkLogoName: null,
                              });
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:underline"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Position Anchor Grid */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                        Logo Position on Video
                      </span>
                      <div dir="ltr" className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'top-left', label: 'Top Left', align: 'justify-start items-start' },
                            { id: 'top-center', label: 'Top Center', align: 'justify-center items-start' },
                            { id: 'top-right', label: 'Top Right', align: 'justify-end items-start' },
                            { id: 'bottom-left', label: 'Bottom Left', align: 'justify-start items-end' },
                            { id: 'bottom-center', label: 'Bottom Center', align: 'justify-center items-end' },
                            { id: 'bottom-right', label: 'Bottom Right', align: 'justify-end items-end' },
                          ] as { id: WatermarkLogoPosition; label: string; align: string }[]
                        ).map((pos) => {
                          const currentPos = project.ornaments.watermarkLogoPosition || 'bottom-right';
                          const selected = currentPos === pos.id;
                          return (
                            <button
                              key={pos.id}
                              type="button"
                              title={pos.label}
                              aria-label={pos.label}
                              onClick={() => onUpdateOrnaments({ watermarkLogoPosition: pos.id })}
                              className={`h-10 p-1.5 rounded-md border flex flex-col justify-between transition-colors ${
                                selected
                                  ? 'bg-[#C9963B]/15 border-[#B8862D] dark:border-[#D4A853] text-[#B8862D] dark:text-[#D4A853]'
                                  : 'bg-white dark:bg-[#0D0F14] border-slate-200 dark:border-white/10 text-slate-500 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-white/25'
                              }`}
                            >
                              <div className={`w-full h-full flex p-0.5 rounded-sm border border-dashed ${selected ? 'border-[#B8862D]/50 dark:border-[#D4A853]/50' : 'border-slate-300/70 dark:border-white/15'} ${pos.align}`}>
                                <span
                                  className={`w-2 h-1.5 rounded-[2px] ${
                                    selected
                                      ? 'bg-[#B8862D] dark:bg-[#D4A853]'
                                      : 'bg-slate-400 dark:bg-zinc-500'
                                  }`}
                                />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Translucency / Opacity Slider */}
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                        <span>Translucency (Opacity)</span>
                        <span className="font-mono-tabular text-slate-800 dark:text-zinc-200">
                          {Math.round((project.ornaments.watermarkLogoOpacity ?? 0.45) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={project.ornaments.watermarkLogoOpacity ?? 0.45}
                        onChange={(e) =>
                          onUpdateOrnaments({
                            watermarkLogoOpacity: parseFloat(e.target.value),
                          })
                        }
                        className="w-full"
                      />
                    </label>

                    {/* Size Slider */}
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                        <span>Logo Size</span>
                        <span className="font-mono-tabular text-slate-800 dark:text-zinc-200">
                          {Math.round((project.ornaments.watermarkLogoScale ?? 0.12) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.06}
                        max={0.28}
                        step={0.01}
                        value={project.ornaments.watermarkLogoScale ?? 0.12}
                        onChange={(e) =>
                          onUpdateOrnaments({
                            watermarkLogoScale: parseFloat(e.target.value),
                          })
                        }
                        className="w-full"
                      />
                    </label>
                  </div>
                )}

                {logoUploadError && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400">
                    {logoUploadError}
                  </p>
                )}
              </div>

              {/* Translucent BayanFrames Attribution Logo */}
              <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="toggle-bayan-badge"
                      className="block text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                    >
                      BayanFrames Badge
                    </label>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 leading-snug">
                      Add a subtle translucent BayanFrames logo to help spread the platform.
                    </p>
                  </div>
                  <SmoothToggle
                    id="toggle-bayan-badge"
                    checked={Boolean(project.ornaments.showBayanBadge)}
                    onChange={(v) =>
                      onUpdateOrnaments({
                        showBayanBadge: v,
                        bayanBadgeCorner: project.ornaments.bayanBadgeCorner || 'bottom-left',
                        bayanBadgeVariant: project.ornaments.bayanBadgeVariant || 'dark',
                        bayanBadgeOpacity: project.ornaments.bayanBadgeOpacity ?? 0.5,
                      })
                    }
                    ariaLabel="Show translucent BayanFrames logo"
                  />
                </div>

                {project.ornaments.showBayanBadge && (
                  <div className="space-y-3 p-2.5 rounded-lg bg-slate-50 dark:bg-[#161922] border border-slate-200 dark:border-white/10">
                    {/* Contrasting studio swatch so both Dark & Bright emblems read crisply */}
                    <div className="rounded-lg bg-gradient-to-br from-[#0F131C] to-[#171D2B] border border-white/10 px-3 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                        Preview
                      </span>
                      <span
                        dir="ltr"
                        style={{ opacity: project.ornaments.bayanBadgeOpacity ?? 0.5 }}
                        className="inline-flex items-center gap-2 select-none"
                      >
                        {(project.ornaments.bayanBadgeMode || 'both') !== 'text' && (
                          <BrandLogo
                            variant={project.ornaments.bayanBadgeVariant || 'dark'}
                            className="w-6 h-6 shadow-sm"
                            alt="BayanFrames"
                          />
                        )}
                        {(project.ornaments.bayanBadgeMode || 'both') !== 'logo' && (
                          <span className="text-xs font-semibold tracking-tight text-white">
                            BayanFrames
                          </span>
                        )}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                        Display Style
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'both', label: 'Both' },
                            { id: 'logo', label: 'Logo Only' },
                            { id: 'text', label: 'Text Only' },
                          ] as { id: BayanBadgeMode; label: string }[]
                        ).map((opt) => {
                          const activeMode = project.ornaments.bayanBadgeMode || 'both';
                          const selected = activeMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onUpdateOrnaments({ bayanBadgeMode: opt.id })}
                              className={`py-1.5 px-2 rounded-md border text-[11px] font-medium transition-colors ${
                                selected
                                  ? 'bg-[#C9963B]/15 border-[#B8862D] dark:border-[#D4A853] text-[#B8862D] dark:text-[#D4A853]'
                                  : 'bg-white dark:bg-[#0D0F14] border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-white/25'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {(project.ornaments.bayanBadgeMode || 'both') !== 'text' && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                          Logo Version
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { id: 'dark', label: 'Dark' },
                              { id: 'light', label: 'Bright' },
                            ] as { id: BayanBadgeVariant; label: string }[]
                          ).map((opt) => {
                            const activeVariant = project.ornaments.bayanBadgeVariant || 'dark';
                            const selected = activeVariant === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => onUpdateOrnaments({ bayanBadgeVariant: opt.id })}
                                className={`h-10 px-2.5 rounded-md border flex items-center justify-center gap-2 text-[11px] font-medium transition-colors ${
                                  selected
                                    ? 'bg-[#C9963B]/15 border-[#B8862D] dark:border-[#D4A853] text-[#B8862D] dark:text-[#D4A853]'
                                    : 'bg-white dark:bg-[#0D0F14] border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-white/25'
                                }`}
                              >
                                <BrandLogo variant={opt.id} className="w-5 h-5" alt="" />
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                        Corner Position
                      </span>
                      <div dir="ltr" className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { id: 'top-left', label: 'Top Left', align: 'justify-start items-start' },
                            { id: 'top-right', label: 'Top Right', align: 'justify-end items-start' },
                            { id: 'bottom-left', label: 'Bottom Left', align: 'justify-start items-end' },
                            { id: 'bottom-right', label: 'Bottom Right', align: 'justify-end items-end' },
                          ] as { id: BayanBrandCorner; label: string; align: string }[]
                        ).map((corner) => {
                          const currentCorner =
                            project.ornaments.bayanBadgeCorner || 'bottom-left';
                          const selected = currentCorner === corner.id;
                          return (
                            <button
                              key={corner.id}
                              type="button"
                              onClick={() => onUpdateOrnaments({ bayanBadgeCorner: corner.id })}
                              className={`h-10 px-2 py-1.5 rounded-md border flex items-center gap-2 text-[11px] font-medium transition-colors ${
                                selected
                                  ? 'bg-[#C9963B]/15 border-[#B8862D] dark:border-[#D4A853] text-[#B8862D] dark:text-[#D4A853]'
                                  : 'bg-white dark:bg-[#0D0F14] border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-white/25'
                              }`}
                            >
                              <span
                                className={`w-6 h-5 shrink-0 flex p-0.5 rounded-[3px] border border-dashed ${
                                  selected
                                    ? 'border-[#B8862D]/50 dark:border-[#D4A853]/50'
                                    : 'border-slate-300/70 dark:border-white/15'
                                } ${corner.align}`}
                                aria-hidden="true"
                              >
                                <span
                                  className={`w-2 h-1.5 rounded-[2px] ${
                                    selected
                                      ? 'bg-[#B8862D] dark:bg-[#D4A853]'
                                      : 'bg-slate-400 dark:bg-zinc-500'
                                  }`}
                                />
                              </span>
                              <span className="truncate">{corner.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Badge Size Presets + Fine Slider */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                        <span>Badge Size</span>
                        <span className="font-mono-tabular text-slate-800 dark:text-zinc-200">
                          {Math.round((project.ornaments.bayanBadgeScale ?? 1) * 100)}%
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { label: 'Small', value: 0.8 },
                            { label: 'Medium', value: 1.0 },
                            { label: 'Large', value: 1.35 },
                          ] as const
                        ).map((preset) => {
                          const currentScale = project.ornaments.bayanBadgeScale ?? 1;
                          const selected = Math.abs(currentScale - preset.value) < 0.03;
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => onUpdateOrnaments({ bayanBadgeScale: preset.value })}
                              className={`py-1 px-2 rounded-md border text-[11px] font-medium transition-colors ${
                                selected
                                  ? 'bg-[#C9963B]/15 border-[#B8862D] dark:border-[#D4A853] text-[#B8862D] dark:text-[#D4A853]'
                                  : 'bg-white dark:bg-[#0D0F14] border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-white/25'
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        type="range"
                        min={0.7}
                        max={1.6}
                        step={0.05}
                        value={project.ornaments.bayanBadgeScale ?? 1}
                        onChange={(e) =>
                          onUpdateOrnaments({
                            bayanBadgeScale: parseFloat(e.target.value),
                          })
                        }
                        aria-label="BayanFrames badge size"
                        className="w-full"
                      />
                    </div>

                    {/* Badge Opacity Slider */}
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                        <span>Badge Opacity</span>
                        <span className="font-mono-tabular text-slate-800 dark:text-zinc-200">
                          {Math.round((project.ornaments.bayanBadgeOpacity ?? 0.5) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.2}
                        max={1}
                        step={0.05}
                        value={project.ornaments.bayanBadgeOpacity ?? 0.5}
                        onChange={(e) =>
                          onUpdateOrnaments({
                            bayanBadgeOpacity: parseFloat(e.target.value),
                          })
                        }
                        aria-label="BayanFrames badge opacity"
                        className="w-full"
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Ordered Step Progression Done CTA */}
      <div className="shrink-0 border-t border-slate-200 dark:border-white/10 bg-slate-50/95 dark:bg-[#0F1218] px-4 py-3 space-y-2">
        <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
          {(['size', 'visual', 'quran', 'style'] as const).map((tabId, idx) => {
            const isCompletedOrCurrent = idx + 1 <= stepConfig.stepNumber;
            return (
              <div
                key={tabId}
                className={`h-1 rounded-full transition-colors duration-200 ${
                  isCompletedOrCurrent
                    ? 'bg-[#B8862D] dark:bg-[#D4A853]'
                    : 'bg-slate-200 dark:bg-white/10'
                }`}
              />
            );
          })}
        </div>
        <button
          type="button"
          onClick={handleDoneStep}
          className="bayan-cta-anticipation w-full py-2.5 px-3.5 rounded-lg bg-[#B8862D] hover:bg-[#9E7122] dark:bg-[#D4A853] dark:hover:bg-[#E0B96B] text-white dark:text-[#0B0E14] font-semibold text-xs flex items-center justify-between gap-2 shadow-sm transition-colors"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{stepConfig.label}</span>
          </span>
          <span className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-mono-tabular opacity-85">
              {stepConfig.stepNumber}/4
            </span>
            {isRtlLanguage(language) ? (
              <ArrowLeft className="w-4 h-4 bayan-cta-arrow" aria-hidden="true" />
            ) : (
              <ArrowRight className="w-4 h-4 bayan-cta-arrow" aria-hidden="true" />
            )}
          </span>
        </button>
      </div>

      {showUnloadPrompt &&
        typeof document !== 'undefined' &&
        createPortal(
          (() => {
            const isRtl = isRtlLanguage(language);
            const ayahCount = Math.max(1, toAyah - fromAyah + 1);
            const ayahRangeLabel =
              fromAyah === toAyah ? String(fromAyah) : `${fromAyah}–${toAyah}`;
            const surahDisplay =
              language === 'ar' ? currentSurahMeta.name : currentSurahMeta.englishName;
            const reciterOption = reciterOptions.find(
              (r) => r.value === project.audio.reciterId
            );
            const reciterDisplay =
              language === 'ar'
                ? reciterOption?.arabicLabel || reciterOption?.label || project.audio.reciterId
                : reciterOption?.label || project.audio.reciterId;
            const translationOption = TRANSLATION_EDITIONS.find(
              (ed) => ed.id === translationEd
            );
            const translationDisplay = translationOption?.name || translationEd;
            const skipTextWhite = skipHoldProgress > 0.42;

            return (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="unloaded-verses-dialog-title"
                dir={isRtl ? 'rtl' : 'ltr'}
                className="bayan-backdrop-in fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
                onClick={(e) => {
                  if (e.target === e.currentTarget && !isLoadingVerses) {
                    cancelSkipHold();
                    setShowUnloadPrompt(false);
                    setPendingTabTarget(null);
                  }
                }}
              >
                <div className="bayan-modal-pop w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#14171F] p-5 sm:p-6 shadow-2xl space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="bayan-icon-pop w-10 h-10 rounded-xl bg-[#C9963B]/15 dark:bg-[#D4A853]/15 border border-[#C9963B]/30 dark:border-[#D4A853]/30 flex items-center justify-center shrink-0">
                        <BookOpen
                          className="w-5 h-5 text-[#B8862D] dark:text-[#D4A853]"
                          aria-hidden="true"
                        />
                      </div>
                      <div
                        className="bayan-pop-item space-y-1 min-w-0"
                        style={{ '--pop-delay': '60ms' } as React.CSSProperties}
                      >
                        <h3
                          id="unloaded-verses-dialog-title"
                          className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug"
                        >
                          {unloadCopy.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-zinc-300">
                          {unloadCopy.body}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isLoadingVerses}
                      onClick={() => {
                        cancelSkipHold();
                        setShowUnloadPrompt(false);
                        setPendingTabTarget(null);
                      }}
                      aria-label={unloadCopy.closeAria}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-50 transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Summary Card with Staggered Micro-Animations */}
                  <div
                    className="bayan-pop-item rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0F1219] divide-y divide-slate-200/80 dark:divide-white/8 overflow-hidden text-xs"
                    style={{ '--pop-delay': '110ms' } as React.CSSProperties}
                  >
                    <div
                      className="bayan-pop-item px-3.5 py-2.5 flex items-center justify-between gap-3"
                      style={{ '--pop-delay': '140ms' } as React.CSSProperties}
                    >
                      <span className="inline-flex items-center gap-2 text-slate-500 dark:text-zinc-400 shrink-0">
                        <BookOpen className="w-3.5 h-3.5 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />
                        <span>{unloadCopy.surahLabel}</span>
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white truncate text-end">
                        {surahDisplay} · {ayahRangeLabel}{' '}
                        <span className="font-normal text-slate-500 dark:text-zinc-400">
                          ({ayahCount}{' '}
                          {ayahCount === 1 ? unloadCopy.ayahSingular : unloadCopy.ayahPlural})
                        </span>
                      </span>
                    </div>

                    <div
                      className="bayan-pop-item px-3.5 py-2.5 flex items-center justify-between gap-3"
                      style={{ '--pop-delay': '190ms' } as React.CSSProperties}
                    >
                      <span className="inline-flex items-center gap-2 text-slate-500 dark:text-zinc-400 shrink-0">
                        <Mic className="w-3.5 h-3.5 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />
                        <span>{unloadCopy.reciterLabel}</span>
                      </span>
                      <div className="min-w-0 text-end">
                        <span className="block font-semibold text-slate-900 dark:text-white truncate">
                          {reciterDisplay}
                        </span>
                        {reciterOption?.badge && (
                          <span className="block text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                            {reciterOption.badge}
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className="bayan-pop-item px-3.5 py-2.5 flex items-center justify-between gap-3"
                      style={{ '--pop-delay': '240ms' } as React.CSSProperties}
                    >
                      <span className="inline-flex items-center gap-2 text-slate-500 dark:text-zinc-400 shrink-0">
                        <Languages className="w-3.5 h-3.5 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />
                        <span>{unloadCopy.translationLabel}</span>
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white truncate text-end">
                        {translationDisplay}
                        {translationOption?.language && (
                          <span className="ms-1.5 font-normal uppercase text-[10px] text-slate-500 dark:text-zinc-400">
                            ({translationOption.language})
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Actions: Long-Press Red Skip + Primary Gold Load */}
                  <div
                    className="bayan-pop-item space-y-2 pt-1"
                    style={{ '--pop-delay': '280ms' } as React.CSSProperties}
                  >
                    <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                      <button
                        type="button"
                        disabled={isLoadingVerses}
                        aria-label={`${unloadCopy.skipBtn} — ${unloadCopy.holdToSkip}`}
                        onPointerDown={(e) => {
                          if (e.button !== 0 && e.pointerType === 'mouse') return;
                          e.currentTarget.setPointerCapture?.(e.pointerId);
                          startSkipHold();
                        }}
                        onPointerUp={cancelSkipHold}
                        onPointerLeave={cancelSkipHold}
                        onPointerCancel={cancelSkipHold}
                        onBlur={cancelSkipHold}
                        onKeyDown={(e) => {
                          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                            e.preventDefault();
                            startSkipHold();
                          }
                        }}
                        onKeyUp={(e) => {
                          if (e.key === ' ' || e.key === 'Enter') {
                            e.preventDefault();
                            cancelSkipHold();
                          }
                        }}
                        onContextMenu={(e) => e.preventDefault()}
                        style={{
                          transform: isHoldingSkip ? 'scale(0.975)' : undefined,
                          boxShadow:
                            skipHoldProgress > 0
                              ? `0 0 ${Math.round(14 * skipHoldProgress)}px rgba(220, 38, 38, ${(
                                  0.25 +
                                  0.35 * skipHoldProgress
                                ).toFixed(2)})`
                              : undefined,
                        }}
                        className={`relative overflow-hidden select-none touch-none px-4 py-2.5 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 transition-[border-color,color,transform,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${
                          isHoldingSkip || skipHoldProgress > 0
                            ? 'border-red-500 dark:border-red-400 bg-red-50 dark:bg-red-950/50'
                            : 'border-slate-200 dark:border-white/15 bg-white dark:bg-[#1B202C] hover:border-red-300 dark:hover:border-red-500/50 hover:text-red-700 dark:hover:text-red-300'
                        } ${
                          skipTextWhite
                            ? 'text-white'
                            : isHoldingSkip
                            ? 'text-red-700 dark:text-red-200'
                            : 'text-slate-700 dark:text-zinc-200'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          style={{
                            transform: `scaleX(${skipHoldProgress})`,
                            transformOrigin: isRtl ? 'right center' : 'left center',
                          }}
                          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-red-700 via-red-600 to-rose-500 will-change-transform"
                        />
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          <AlertTriangle
                            className={`w-3.5 h-3.5 transition-transform duration-150 ${
                              isHoldingSkip ? 'scale-110' : 'opacity-70'
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            {isHoldingSkip ? unloadCopy.keepHolding : unloadCopy.holdToSkip}
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isLoadingVerses}
                        onClick={() => void handleLoadAndContinue()}
                        className="bayan-cta-anticipation px-4 py-2.5 rounded-lg bg-[#C9963B] hover:bg-[#B5832E] dark:bg-[#D4A853] dark:hover:bg-[#E0B96B] disabled:opacity-60 text-xs font-semibold text-white dark:text-[#0D0F14] inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
                      >
                        {isLoadingVerses ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{isLoadingVerses ? unloadCopy.loading : unloadCopy.loadAndContinue}</span>
                      </button>
                    </div>
                    <p className="text-[10px] text-center sm:text-end text-slate-400 dark:text-zinc-500">
                      {unloadCopy.skipHoldHint}
                    </p>
                  </div>
                </div>
              </div>
            );
          })(),
          document.body
        )}
    </aside>
  );
};
