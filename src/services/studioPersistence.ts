import {
  AmbientSoundId,
  AppSection,
  ArabicFontId,
  AudioConfig,
  AudioUnavailableReason,
  BackgroundKind,
  BackgroundSettings,
  CitationFormat,
  CitationPosition,
  CitationStyle,
  LayoutTemplateId,
  MotionMode,
  OrnamentSettings,
  ProceduralDesignId,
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
import { INCLUDED_PHOTOS, INCLUDED_VIDEOS, PROCEDURAL_DESIGNS } from '../data/backgrounds';
import { VIDEO_FORMATS } from '../data/formats';
import { InspectorTab } from '../components/InspectorPanel';
import { ExportCodecPreference } from './videoExporter';
import { sanitizeMediaUrl } from '../utils/safeUrl';

const DRAFT_STORAGE_PREFIX = 'bayan_studio_draft_v1_';
const LAST_DRAFT_KEY = 'bayan_studio_draft_v1_last';
const RESUME_ROUTE_KEY = 'bayan_studio_resume_route_v1';

const VALID_SECTIONS: ReadonlyArray<AppSection> = ['studio', 'quran', 'templates', 'export'];
const VALID_INSPECTOR_TABS: ReadonlyArray<InspectorTab> = [
  'size',
  'visual',
  'quran',
  'style',
];
const VALID_MOTIONS: ReadonlyArray<MotionMode> = ['zoom-in', 'zoom-out', 'drift', 'static'];
const VALID_BG_KINDS: ReadonlyArray<BackgroundKind> = [
  'photo',
  'video',
  'design',
  'custom-image',
  'custom-video',
];
const VALID_LAYOUTS: ReadonlyArray<LayoutTemplateId> = [
  'editorial',
  'lower-third',
  'glass-card',
  'poster',
  'mihrab-arch',
  'top-focus',
  'split-band',
  'side-quote',
];
const VALID_ANIMATIONS: ReadonlyArray<TextAnimationId> = [
  'fade-float',
  'crossfade',
  'slide-up',
  'slide-down',
  'scale-bloom',
  'curtain-up',
  'type-glow',
  'static',
];
const VALID_CODECS: ReadonlyArray<ExportCodecPreference> = ['auto', 'mp4', 'webm'];
const VALID_LOGO_POSITIONS: ReadonlyArray<WatermarkLogoPosition> = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];
const VALID_BAYAN_CORNERS: ReadonlyArray<BayanBrandCorner> = [
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
];
const VALID_BAYAN_MODES: ReadonlyArray<BayanBadgeMode> = ['both', 'logo', 'text'];
const VALID_BAYAN_VARIANTS: ReadonlyArray<BayanBadgeVariant> = ['dark', 'light'];
const VALID_CITATION_FORMATS: ReadonlyArray<CitationFormat> = [
  'english',
  'arabic',
  'bilingual',
  'short',
  'surah-only',
];
const VALID_CITATION_STYLES: ReadonlyArray<CitationStyle> = ['minimal', 'pill', 'ornamented'];
const VALID_CITATION_POSITIONS: ReadonlyArray<CitationPosition> = [
  'below-verse',
  'above-verse',
  'bottom-footer',
];

export interface StudioWorkspaceSnapshot {
  version: 1;
  savedAtMs: number;
  project: StudioProject;
  activeSection: AppSection;
  inspectorTab: InspectorTab;
  activeSlideIndex: number;
  selectedExportFormats: VideoFormatId[];
  exportQualityScale: 1 | 0.67;
  exportCodecPref: ExportCodecPreference;
}

function clampNumber(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function boundString(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  return val.slice(0, maxLen);
}

function isEphemeralBlobOrData(url: unknown): boolean {
  if (typeof url !== 'string') return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  return trimmed.startsWith('blob:');
}

function normalizeSlide(raw: unknown, idx: number): QuranSlide | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<QuranSlide>;
  const arabicText = boundString(s.arabicText, '', 4000).trim();
  if (!arabicText) return null;

  const slide: QuranSlide = {
    id: boundString(s.id, `slide-${idx + 1}`, 128) || `slide-${idx + 1}`,
    arabicText,
    translationText: boundString(s.translationText, '', 4000),
    referenceLabel: boundString(s.referenceLabel, '', 200),
    durationSec: Number(clampNumber(s.durationSec, 6, 0.5, 600).toFixed(3)),
  };

  if (typeof s.surahNumber === 'number' && Number.isFinite(s.surahNumber)) {
    slide.surahNumber = Math.max(1, Math.min(114, Math.round(s.surahNumber)));
  }
  if (typeof s.surahNameArabic === 'string' && s.surahNameArabic.trim()) {
    slide.surahNameArabic = s.surahNameArabic.trim().slice(0, 120);
  }
  if (typeof s.surahNameEnglish === 'string' && s.surahNameEnglish.trim()) {
    slide.surahNameEnglish = s.surahNameEnglish.trim().slice(0, 120);
  }
  if (typeof s.ayahNumber === 'number' && Number.isFinite(s.ayahNumber)) {
    slide.ayahNumber = Math.max(1, Math.min(300, Math.round(s.ayahNumber)));
  }
  if (typeof s.audioUrl === 'string') {
    const safeAudio = sanitizeMediaUrl(s.audioUrl, { allowBlob: false, allowRelative: true });
    if (safeAudio) {
      slide.audioUrl = safeAudio.slice(0, 1024);
    }
  }
  if (Array.isArray(s.extraAudioUrls) && s.extraAudioUrls.length > 0) {
    const safeExtras: string[] = [];
    for (const item of s.extraAudioUrls) {
      if (typeof item !== 'string') continue;
      const safeUrl = sanitizeMediaUrl(item, { allowBlob: false, allowRelative: true });
      if (safeUrl) {
        safeExtras.push(safeUrl.slice(0, 1024));
        if (safeExtras.length >= 6) break;
      }
    }
    if (safeExtras.length > 0) {
      slide.extraAudioUrls = safeExtras;
    }
  }
  if (
    Array.isArray(s.audioMergeRange) &&
    s.audioMergeRange.length === 2 &&
    typeof s.audioMergeRange[0] === 'number' &&
    typeof s.audioMergeRange[1] === 'number' &&
    Number.isFinite(s.audioMergeRange[0]) &&
    Number.isFinite(s.audioMergeRange[1])
  ) {
    const f0 = Math.max(0, Math.min(1, s.audioMergeRange[0]));
    const f1 = Math.max(0, Math.min(1, s.audioMergeRange[1]));
    if (f0 < f1) {
      slide.audioMergeRange = [f0, f1];
    }
  }
  if (typeof s.audioStartSec === 'number' && Number.isFinite(s.audioStartSec)) {
    slide.audioStartSec = Math.max(0, Math.min(14400, s.audioStartSec));
  }
  if (typeof s.audioEndSec === 'number' && Number.isFinite(s.audioEndSec)) {
    slide.audioEndSec = Math.max(0, Math.min(14400, s.audioEndSec));
  }
  if (
    s.audioUnavailableReason === 'surah-not-recorded' ||
    s.audioUnavailableReason === 'verse-not-recorded' ||
    s.audioUnavailableReason === 'audio-unavailable'
  ) {
    slide.audioUnavailableReason = s.audioUnavailableReason as AudioUnavailableReason;
  }

  return slide;
}

export function sanitizeStudioSnapshot(
  raw: unknown,
  fallbackProject: StudioProject
): StudioWorkspaceSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawProject = (obj.project && typeof obj.project === 'object'
    ? obj.project
    : obj) as Record<string, unknown>;

  const validFormatIds = new Set(VIDEO_FORMATS.map((f) => f.id));
  const rawFormatId = rawProject.formatId as VideoFormatId;
  const formatId: VideoFormatId = validFormatIds.has(rawFormatId)
    ? rawFormatId
    : fallbackProject.formatId;

  const customWidth = Math.round(
    clampNumber(rawProject.customWidth, fallbackProject.customWidth, 240, 4096)
  );
  const customHeight = Math.round(
    clampNumber(rawProject.customHeight, fallbackProject.customHeight, 240, 4096)
  );

  // Sanitize BackgroundSettings (never persist invalid blob: URLs)
  const rawBg = (rawProject.background && typeof rawProject.background === 'object'
    ? rawProject.background
    : {}) as Partial<BackgroundSettings>;

  const validPhotoIds = new Set(INCLUDED_PHOTOS.map((p) => p.id));
  const validVideoIds = new Set(INCLUDED_VIDEOS.map((v) => v.id));
  const validDesignIds = new Set(PROCEDURAL_DESIGNS.map((d) => d.id));

  const photoId =
    rawBg.photoId && validPhotoIds.has(rawBg.photoId)
      ? rawBg.photoId
      : fallbackProject.background.photoId;
  const videoId =
    rawBg.videoId && validVideoIds.has(rawBg.videoId)
      ? rawBg.videoId
      : fallbackProject.background.videoId || INCLUDED_VIDEOS[0].id;
  const designId: ProceduralDesignId =
    rawBg.designId && validDesignIds.has(rawBg.designId)
      ? rawBg.designId
      : fallbackProject.background.designId;

  let kind: BackgroundKind =
    rawBg.kind && VALID_BG_KINDS.includes(rawBg.kind)
      ? rawBg.kind
      : fallbackProject.background.kind;

  // Strip ephemeral blob: or unsafe custom URLs during durable serialization/restoration
  let customMediaUrl: string | null =
    typeof rawBg.customMediaUrl === 'string' && !isEphemeralBlobOrData(rawBg.customMediaUrl)
      ? sanitizeMediaUrl(rawBg.customMediaUrl, { allowBlob: false, allowRelative: true })?.slice(0, 1024) ?? null
      : null;
  let customMediaName: string | null =
    customMediaUrl && typeof rawBg.customMediaName === 'string'
      ? rawBg.customMediaName.slice(0, 200)
      : null;

  if ((kind === 'custom-image' || kind === 'custom-video') && !customMediaUrl) {
    kind = kind === 'custom-video' ? 'video' : 'photo';
    customMediaName = null;
  }

  const background: BackgroundSettings = {
    kind,
    photoId,
    videoId,
    designId,
    customMediaUrl,
    customMediaName,
    scrimOpacity: Number(
      clampNumber(rawBg.scrimOpacity, fallbackProject.background.scrimOpacity, 0, 0.9).toFixed(2)
    ),
    blurPx: Math.round(clampNumber(rawBg.blurPx, fallbackProject.background.blurPx, 0, 24)),
    vignette: Number(
      clampNumber(rawBg.vignette, fallbackProject.background.vignette, 0, 1).toFixed(2)
    ),
    motion:
      rawBg.motion && VALID_MOTIONS.includes(rawBg.motion)
        ? rawBg.motion
        : fallbackProject.background.motion,
  };

  // Sanitize TypographySettings
  const rawTypo = (rawProject.typography && typeof rawProject.typography === 'object'
    ? rawProject.typography
    : {}) as Partial<TypographySettings>;
  const typography: TypographySettings = {
    arabicFont: (boundString(
      rawTypo.arabicFont,
      fallbackProject.typography.arabicFont,
      80
    ).trim() || fallbackProject.typography.arabicFont) as ArabicFontId,
    translationFont: (boundString(
      rawTypo.translationFont,
      fallbackProject.typography.translationFont,
      80
    ).trim() || fallbackProject.typography.translationFont) as TranslationFontId,
    arabicScale: Number(
      clampNumber(rawTypo.arabicScale, fallbackProject.typography.arabicScale, 0.7, 1.4).toFixed(2)
    ),
    translationScale: Number(
      clampNumber(
        rawTypo.translationScale,
        fallbackProject.typography.translationScale,
        0.7,
        1.4
      ).toFixed(2)
    ),
    textColor: boundString(rawTypo.textColor, fallbackProject.typography.textColor, 32) || '#F8F5EE',
    accentColor:
      boundString(rawTypo.accentColor, fallbackProject.typography.accentColor, 32) || '#D4A853',
    showTranslation:
      typeof rawTypo.showTranslation === 'boolean'
        ? rawTypo.showTranslation
        : fallbackProject.typography.showTranslation,
    showReference:
      typeof rawTypo.showReference === 'boolean'
        ? rawTypo.showReference
        : fallbackProject.typography.showReference,
    referenceFormat:
      rawTypo.referenceFormat && VALID_CITATION_FORMATS.includes(rawTypo.referenceFormat)
        ? rawTypo.referenceFormat
        : (fallbackProject.typography.referenceFormat || 'english'),
    referenceStyle:
      rawTypo.referenceStyle && VALID_CITATION_STYLES.includes(rawTypo.referenceStyle)
        ? rawTypo.referenceStyle
        : (fallbackProject.typography.referenceStyle || 'minimal'),
    referencePosition:
      rawTypo.referencePosition && VALID_CITATION_POSITIONS.includes(rawTypo.referencePosition)
        ? rawTypo.referencePosition
        : (fallbackProject.typography.referencePosition || 'below-verse'),
    referenceScale: Number(
      clampNumber(
        rawTypo.referenceScale,
        fallbackProject.typography.referenceScale ?? 1,
        0.75,
        1.4
      ).toFixed(2)
    ),
    showBismillah:
      typeof rawTypo.showBismillah === 'boolean'
        ? rawTypo.showBismillah
        : fallbackProject.typography.showBismillah,
    showAyahNumber:
      typeof rawTypo.showAyahNumber === 'boolean'
        ? rawTypo.showAyahNumber
        : (fallbackProject.typography.showAyahNumber ?? true),
  };

  // Sanitize OrnamentSettings
  const rawOrn = (rawProject.ornaments && typeof rawProject.ornaments === 'object'
    ? rawProject.ornaments
    : {}) as Partial<OrnamentSettings>;
  const watermarkLogoUrl =
    typeof rawOrn.watermarkLogoUrl === 'string'
      ? sanitizeMediaUrl(rawOrn.watermarkLogoUrl, {
          allowBlob: false,
          allowRelative: false,
          allowSafeDataImage: true,
          maxDataUrlLength: 400_000,
        })
      : null;
  const watermarkLogoName =
    watermarkLogoUrl && typeof rawOrn.watermarkLogoName === 'string'
      ? rawOrn.watermarkLogoName.slice(0, 120)
      : null;
  const watermarkLogoPosition: WatermarkLogoPosition =
    rawOrn.watermarkLogoPosition && VALID_LOGO_POSITIONS.includes(rawOrn.watermarkLogoPosition)
      ? rawOrn.watermarkLogoPosition
      : fallbackProject.ornaments.watermarkLogoPosition || 'bottom-right';
  const watermarkLogoOpacity = Number(
    clampNumber(
      rawOrn.watermarkLogoOpacity,
      fallbackProject.ornaments.watermarkLogoOpacity ?? 0.55,
      0.1,
      1
    ).toFixed(2)
  );
  const watermarkLogoScale = Number(
    clampNumber(
      rawOrn.watermarkLogoScale,
      fallbackProject.ornaments.watermarkLogoScale ?? 0.12,
      0.06,
      0.28
    ).toFixed(2)
  );
  const showBayanBadge =
    typeof rawOrn.showBayanBadge === 'boolean'
      ? rawOrn.showBayanBadge
      : (fallbackProject.ornaments.showBayanBadge ?? false);
  const bayanBadgeCorner: BayanBrandCorner =
    rawOrn.bayanBadgeCorner && VALID_BAYAN_CORNERS.includes(rawOrn.bayanBadgeCorner)
      ? rawOrn.bayanBadgeCorner
      : (fallbackProject.ornaments.bayanBadgeCorner || 'bottom-left');
  const bayanBadgeMode: BayanBadgeMode =
    rawOrn.bayanBadgeMode && VALID_BAYAN_MODES.includes(rawOrn.bayanBadgeMode)
      ? rawOrn.bayanBadgeMode
      : (fallbackProject.ornaments.bayanBadgeMode || 'both');
  const bayanBadgeVariant: BayanBadgeVariant =
    rawOrn.bayanBadgeVariant && VALID_BAYAN_VARIANTS.includes(rawOrn.bayanBadgeVariant)
      ? rawOrn.bayanBadgeVariant
      : (fallbackProject.ornaments.bayanBadgeVariant || 'dark');
  const bayanBadgeScale = Number(
    clampNumber(
      rawOrn.bayanBadgeScale,
      fallbackProject.ornaments.bayanBadgeScale ?? 1,
      0.7,
      1.6
    ).toFixed(2)
  );
  const bayanBadgeOpacity = Number(
    clampNumber(
      rawOrn.bayanBadgeOpacity,
      fallbackProject.ornaments.bayanBadgeOpacity ?? 0.5,
      0.2,
      1
    ).toFixed(2)
  );
  const ornaments: OrnamentSettings = {
    layout:
      rawOrn.layout && VALID_LAYOUTS.includes(rawOrn.layout)
        ? rawOrn.layout
        : fallbackProject.ornaments.layout,
    animation:
      rawOrn.animation && VALID_ANIMATIONS.includes(rawOrn.animation)
        ? rawOrn.animation
        : fallbackProject.ornaments.animation,
    showFrame:
      typeof rawOrn.showFrame === 'boolean'
        ? rawOrn.showFrame
        : fallbackProject.ornaments.showFrame,
    showProgressBar:
      typeof rawOrn.showProgressBar === 'boolean'
        ? rawOrn.showProgressBar
        : fallbackProject.ornaments.showProgressBar,
    watermark: boundString(rawOrn.watermark, fallbackProject.ornaments.watermark, 120),
    watermarkLogoUrl,
    watermarkLogoName,
    watermarkLogoPosition,
    watermarkLogoOpacity,
    watermarkLogoScale,
    showBayanBadge,
    bayanBadgeCorner,
    bayanBadgeMode,
    bayanBadgeVariant,
    bayanBadgeScale,
    bayanBadgeOpacity,
  };

  // Sanitize AudioConfig
  const rawAudio = (rawProject.audio && typeof rawProject.audio === 'object'
    ? rawProject.audio
    : {}) as Partial<AudioConfig>;
  let audioMode: AudioConfig['mode'] =
    rawAudio.mode === 'none' || rawAudio.mode === 'reciter' || rawAudio.mode === 'custom'
      ? rawAudio.mode
      : fallbackProject.audio.mode;
  let customAudioUrl: string | null =
    typeof rawAudio.customAudioUrl === 'string' && !isEphemeralBlobOrData(rawAudio.customAudioUrl)
      ? sanitizeMediaUrl(rawAudio.customAudioUrl, { allowBlob: false, allowRelative: true })?.slice(0, 1024) ?? null
      : null;
  let customAudioName: string | null =
    customAudioUrl && typeof rawAudio.customAudioName === 'string'
      ? rawAudio.customAudioName.slice(0, 200)
      : null;

  if (audioMode === 'custom' && !customAudioUrl) {
    audioMode = 'reciter';
    customAudioName = null;
  }

  const audio: AudioConfig = {
    mode: audioMode,
    reciterId:
      boundString(rawAudio.reciterId, fallbackProject.audio.reciterId, 120) ||
      fallbackProject.audio.reciterId,
    customAudioUrl,
    customAudioName,
    volume: Number(clampNumber(rawAudio.volume, fallbackProject.audio.volume, 0, 1).toFixed(2)),
    autoFitDuration:
      typeof rawAudio.autoFitDuration === 'boolean'
        ? rawAudio.autoFitDuration
        : fallbackProject.audio.autoFitDuration,
    ambientSound: 'none' as AmbientSoundId,
    ambientVolume: 0,
  };

  // Sanitize slides
  const rawSlides = Array.isArray(rawProject.slides) ? rawProject.slides : [];
  const normalizedSlides = rawSlides
    .slice(0, 150)
    .map((s, idx) => normalizeSlide(s, idx))
    .filter((s): s is QuranSlide => s !== null);
  const slides = normalizedSlides.length > 0 ? normalizedSlides : fallbackProject.slides;

  const project: StudioProject = {
    title: boundString(rawProject.title, fallbackProject.title, 200).trim() || fallbackProject.title,
    formatId,
    customWidth,
    customHeight,
    background,
    typography,
    ornaments,
    slides,
    audio,
  };

  const uiRaw = (obj.ui && typeof obj.ui === 'object' ? obj.ui : obj) as Record<string, unknown>;
  const activeSection = VALID_SECTIONS.includes(uiRaw.activeSection as AppSection)
    ? (uiRaw.activeSection as AppSection)
    : 'studio';
  const inspectorTab = VALID_INSPECTOR_TABS.includes(uiRaw.inspectorTab as InspectorTab)
    ? (uiRaw.inspectorTab as InspectorTab)
    : 'size';
  const activeSlideIndex = Math.max(
    0,
    Math.min(
      slides.length - 1,
      Math.round(clampNumber(uiRaw.activeSlideIndex, 0, 0, slides.length - 1))
    )
  );

  const rawSelectedFormats = Array.isArray(uiRaw.selectedExportFormats)
    ? (uiRaw.selectedExportFormats as unknown[])
        .filter((f): f is VideoFormatId => typeof f === 'string' && validFormatIds.has(f as VideoFormatId))
        .slice(0, 7)
    : [];
  const selectedExportFormats =
    rawSelectedFormats.length > 0 ? rawSelectedFormats : [formatId];

  const exportQualityScale: 1 | 0.67 = uiRaw.exportQualityScale === 0.67 ? 0.67 : 1;
  const exportCodecPref = VALID_CODECS.includes(uiRaw.exportCodecPref as ExportCodecPreference)
    ? (uiRaw.exportCodecPref as ExportCodecPreference)
    : 'auto';

  const savedAtMs = clampNumber(
    obj.savedAtMs ?? obj.updatedAtClientMs,
    Date.now(),
    0,
    9_999_999_999_999
  );

  return {
    version: 1,
    savedAtMs,
    project,
    activeSection,
    inspectorTab,
    activeSlideIndex,
    selectedExportFormats,
    exportQualityScale,
    exportCodecPref,
  };
}

export function loadLocalStudioDraft(
  userId: string | null | undefined,
  fallbackProject: StudioProject
): StudioWorkspaceSnapshot | null {
  try {
    const keys = userId
      ? [`${DRAFT_STORAGE_PREFIX}${userId}`, LAST_DRAFT_KEY]
      : [LAST_DRAFT_KEY, `${DRAFT_STORAGE_PREFIX}guest`];

    let best: StudioWorkspaceSnapshot | null = null;
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = sanitizeStudioSnapshot(JSON.parse(raw), fallbackProject);
      if (parsed && (!best || parsed.savedAtMs > best.savedAtMs)) {
        best = parsed;
      }
    }
    return best;
  } catch {
    return null;
  }
}

export function saveLocalStudioDraft(
  userId: string | null | undefined,
  snapshot: StudioWorkspaceSnapshot,
  fallbackProject: StudioProject
): StudioWorkspaceSnapshot | null {
  const clean = sanitizeStudioSnapshot(snapshot, fallbackProject);
  if (!clean) return null;
  try {
    const encoded = JSON.stringify(clean);
    const scopedKey = userId ? `${DRAFT_STORAGE_PREFIX}${userId}` : `${DRAFT_STORAGE_PREFIX}guest`;
    localStorage.setItem(scopedKey, encoded);
    localStorage.setItem(LAST_DRAFT_KEY, encoded);
  } catch {
    // Ignore storage quota/privacy restrictions cleanly
  }
  return clean;
}

export function setStudioResumeRouteFlag(resumeStudio: boolean): void {
  try {
    if (resumeStudio) {
      localStorage.setItem(RESUME_ROUTE_KEY, 'studio');
    } else {
      localStorage.setItem(RESUME_ROUTE_KEY, 'home');
    }
  } catch {
    // ignore storage errors
  }
}

export function shouldResumeStudioRoute(): boolean {
  try {
    return localStorage.getItem(RESUME_ROUTE_KEY) === 'studio';
  } catch {
    return false;
  }
}
