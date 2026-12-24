export type VideoFormatId =
  | 'reels-tiktok-shorts'
  | 'ig-portrait'
  | 'square-social'
  | 'youtube-landscape'
  | 'facebook-wide'
  | 'pinterest-pin'
  | 'custom';

export interface VideoFormat {
  id: VideoFormatId;
  name: string;
  platforms: string;
  aspectRatioLabel: string;
  width: number;
  height: number;
  safeZone: 'vertical-social' | 'square' | 'landscape' | 'none';
}

export type ProceduralDesignId =
  | 'geometric-khatam'
  | 'celestial-dusk'
  | 'archival-parchment'
  | 'lantern-dust'
  | 'obsidian-sheen'
  | 'arabesque-wave'
  | 'starfield-zenith'
  | 'mihrab-light'
  | 'dawn-alabaster'
  | 'emerald-girih'
  | 'crescent-eclipse'
  | 'silk-calligraphy-ivory'
  | 'andalusian-muqarnas'
  | 'rain-on-obsidian'
  | 'sapphire-aurora'
  | 'sandstone-dunes'
  | 'jade-courtyard-tile'
  | 'amber-sunbeams'
  | 'moonlit-ripples'
  | 'parchment-emerald'
  | 'velvet-crimson-gold'
  | 'misty-mountains-ink'
  | 'golden-astrolabe'
  | 'pearl-marble-veins'
  | 'desert-starlight'
  | 'emerald-astrolabe'
  | 'golden-mashrabiya'
  | 'indigo-rain-ripples'
  | 'silk-twilight-dune'
  | 'dawn-minaret-rays'
  | 'cypress-night-breeze'
  | 'turquoise-oasis-caustics'
  | 'calligraphic-gold-mist'
  | 'obsidian-horizon-pulse'
  | 'snowfall-pine-dusk'
  | 'amber-mosque-arches';

export type BackgroundKind = 'photo' | 'video' | 'design' | 'custom-image' | 'custom-video';

export interface IncludedPhoto {
  id: string;
  name: string;
  mood: string;
  src: string;
}

export interface IncludedVideo {
  id: string;
  name: string;
  mood: string;
  src: string;
  poster: string;
}

export interface ProceduralDesign {
  id: ProceduralDesignId;
  name: string;
  description: string;
  previewBg: string;
  defaultTextColor: string;
  defaultAccentColor: string;
  isLightSurface?: boolean;
}

export type MotionMode = 'zoom-in' | 'zoom-out' | 'drift' | 'static';

export interface BackgroundSettings {
  kind: BackgroundKind;
  photoId: string;
  videoId?: string;
  designId: ProceduralDesignId;
  customMediaUrl: string | null;
  customMediaName: string | null;
  scrimOpacity: number; // 0 to 0.9
  blurPx: number; // 0 to 24
  vignette: number; // 0 to 1
  motion: MotionMode;
}

export type LayoutTemplateId =
  | 'editorial'
  | 'lower-third'
  | 'glass-card'
  | 'poster'
  | 'mihrab-arch'
  | 'top-focus'
  | 'split-band'
  | 'side-quote';
export type TextAnimationId =
  | 'fade-float'
  | 'crossfade'
  | 'slide-up'
  | 'slide-down'
  | 'scale-bloom'
  | 'curtain-up'
  | 'type-glow'
  | 'static';
export type ArabicFontId =
  | 'KFGQPC Uthmanic Script HAFS'
  | 'Amiri Quran'
  | 'Amiri'
  | 'Scheherazade New'
  | 'Noto Naskh Arabic'
  | 'Alkalami'
  | 'Gulzar'
  | 'Katibeh'
  | 'Lateef'
  | 'Markazi Text'
  | 'Harmattan'
  | 'Mirza'
  | 'Aref Ruqaa'
  | 'Aref Ruqaa Ink'
  | 'Rakkas'
  | 'Noto Kufi Arabic'
  | 'Reem Kufi'
  | 'Reem Kufi Fun'
  | 'Kufam'
  | 'El Messiri'
  | 'Cairo'
  | 'Tajawal'
  | 'IBM Plex Sans Arabic'
  | 'Readex Pro'
  | 'Vazirmatn'
  | 'Changa'
  | 'Almarai'
  | 'Mada';

export type TranslationFontId =
  | 'Plus Jakarta Sans'
  | 'Cormorant Garamond'
  | 'Lora'
  | 'DM Sans'
  | 'Playfair Display'
  | 'EB Garamond'
  | 'Merriweather'
  | 'Crimson Pro'
  | 'Cinzel'
  | 'Inter'
  | 'Outfit';

export type CitationFormat = 'english' | 'arabic' | 'bilingual' | 'short' | 'surah-only';
export type CitationStyle = 'minimal' | 'pill' | 'ornamented';
export type CitationPosition = 'below-verse' | 'above-verse' | 'bottom-footer';

export interface TypographySettings {
  arabicFont: ArabicFontId;
  translationFont: TranslationFontId;
  arabicScale: number; // 0.7 to 1.4
  translationScale: number; // 0.7 to 1.4
  textColor: string;
  accentColor: string;
  showTranslation: boolean;
  showReference: boolean;
  referenceFormat?: CitationFormat;
  referenceStyle?: CitationStyle;
  referencePosition?: CitationPosition;
  referenceScale?: number; // 0.75 to 1.4
  showBismillah: boolean;
  showAyahNumber?: boolean;
}

export type WatermarkLogoPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type BayanBrandCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type BayanBadgeMode = 'both' | 'logo' | 'text';
export type BayanBadgeVariant = 'dark' | 'light';

export interface OrnamentSettings {
  layout: LayoutTemplateId;
  animation: TextAnimationId;
  showFrame: boolean;
  showProgressBar: boolean;
  watermark: string;
  watermarkLogoUrl?: string | null;
  watermarkLogoName?: string | null;
  watermarkLogoPosition?: WatermarkLogoPosition;
  watermarkLogoOpacity?: number; // 0.1 to 1 (default 0.45)
  watermarkLogoScale?: number; // 0.06 to 0.28 of min dimension (default 0.12)
  showBayanBadge?: boolean;
  bayanBadgeCorner?: BayanBrandCorner;
  bayanBadgeMode?: BayanBadgeMode;
  bayanBadgeVariant?: BayanBadgeVariant;
  bayanBadgeScale?: number; // 0.7 to 1.6 (default 1)
  bayanBadgeOpacity?: number; // 0.2 to 1 (default 0.5)
}

export type AudioUnavailableReason =
  | 'surah-not-recorded'
  | 'verse-not-recorded'
  | 'audio-unavailable';

export interface QuranSlide {
  id: string;
  surahNumber?: number;
  surahNameArabic?: string;
  surahNameEnglish?: string;
  ayahNumber?: number;
  arabicText: string;
  translationText: string;
  referenceLabel: string;
  durationSec: number;
  audioUrl?: string;
  audioStartSec?: number;
  audioEndSec?: number;
  extraAudioUrls?: string[];
  audioMergeRange?: [number, number];
  audioUnavailableReason?: AudioUnavailableReason;
}

export type QuranRiwayah =
  | "Hafs 'an Asim"
  | "Warsh 'an Nafi'"
  | "Qaloon 'an Nafi'"
  | "Al-Douri 'an Abi Amr"
  | "Al-Soosi 'an Abi Amr"
  | "Shu'bah 'an Asim"
  | "Al-Bazzi 'an Ibn Kathir";

export interface ReciterOption {
  id: string;
  name: string;
  arabicName?: string;
  style: string;
  riwayah: QuranRiwayah;
  source: 'islamic-network' | 'everyayah' | 'mp3quran-timed';
  edition: string;
  bitrate?: 192 | 128 | 64 | 48 | 40 | 32;
  mp3quranReadId?: number;
  mp3quranFolderUrl?: string;
  availableSurahs?: number[];
}

export interface TranslationEdition {
  id: string;
  name: string;
  language: string;
}

export type AmbientSoundId =
  | 'none'
  | 'rain'
  | 'heavy_rain'
  | 'rain_leaves'
  | 'rain_lake'
  | 'thunder'
  | 'thunder_2'
  | 'wind'
  | 'wind_2'
  | 'snow_wind'
  | 'desert_wind'
  | 'waves'
  | 'waves_2'
  | 'river'
  | 'river_2'
  | 'brook'
  | 'waterfall'
  | 'waterfall_2'
  | 'birds'
  | 'morning_forest'
  | 'birds_3'
  | 'seagulls'
  | 'leaves'
  | 'leaves_2'
  | 'cricket'
  | 'cricket_2'
  | 'owl'
  | 'owl_2'
  | 'frogs'
  | 'fire'
  | 'fire_2';

export interface AudioConfig {
  mode: 'none' | 'reciter' | 'custom';
  reciterId: string;
  customAudioUrl: string | null;
  customAudioName: string | null;
  volume: number; // 0 to 1
  autoFitDuration: boolean;
  ambientSound: AmbientSoundId;
  ambientVolume: number; // 0 to 1
}

export interface StudioProject {
  title: string;
  formatId: VideoFormatId;
  customWidth: number;
  customHeight: number;
  background: BackgroundSettings;
  typography: TypographySettings;
  ornaments: OrnamentSettings;
  slides: QuranSlide[];
  audio: AudioConfig;
}

export interface StudioPreset {
  id: string;
  name: string;
  summary: string;
  formatId: VideoFormatId;
  background: Partial<BackgroundSettings>;
  typography: Partial<TypographySettings>;
  ornaments: Partial<OrnamentSettings>;
  audio?: Partial<Pick<AudioConfig, 'ambientSound' | 'ambientVolume' | 'reciterId'>>;
  slides: QuranSlide[];
}

export type AppSection = 'studio' | 'quran' | 'templates' | 'export';
